// Multi-Wallet Connector for Terra Classic
// Supports: Terra Station WalletConnect/extension bridge, Galaxy Station, Keplr

class WalletConnector {
    constructor() {
        this.currentWallet = null;
        this.currentAddress = null;
        this.currentWalletType = null;
    }

    getBridge() {
        return window.NectarTerraWalletBridge || null;
    }

    canUseBridge() {
        const bridge = this.getBridge();
        return Boolean(bridge && typeof bridge.isAvailable === 'function' && bridge.isAvailable());
    }

    isMobileBrowser() {
        return /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(navigator.userAgent || '');
    }

    getLegacyWalletType() {
        if (window.terra) return 'terra-station';
        if (window.keplr) return 'keplr';
        if (window.galaxyStation) return 'galaxy-station';
        return null;
    }

    getWalletType() {
        if (this.currentWalletType) return this.currentWalletType;

        const legacyType = this.getLegacyWalletType();
        const bridgeAvailable = this.canUseBridge();

        if (legacyType) {
            return legacyType;
        }

        if (bridgeAvailable) {
            return 'terra-bridge';
        }

        return null;
    }

    async withTimeout(promise, ms, message) {
        let timer = null;
        const timeout = new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error(message)), ms);
        });

        try {
            return await Promise.race([promise, timeout]);
        } finally {
            clearTimeout(timer);
        }
    }

    async connect() {
        const walletType = this.getWalletType();
        
        if (!walletType) {
            throw new Error('No wallet found. Please install Terra Station, open the site in Terra Station Mobile, or use Galaxy Station/Keplr.');
        }

        try {
            switch (walletType) {
                case 'terra-bridge':
                    return await this.connectTerraBridge();
                case 'terra-station':
                    return await this.connectTerraStation();
                case 'keplr':
                    return await this.connectKeplr();
                case 'galaxy-station':
                    return await this.connectGalaxyStation();
                default:
                    throw new Error('Unsupported wallet');
            }
        } catch (error) {
            console.error('Wallet connection error:', error);
            throw error;
        }
    }

    async connectTerraBridge() {
        const bridge = this.getBridge();
        if (!bridge) {
            throw new Error('Terra wallet bridge is not loaded');
        }

        try {
            const result = await this.withTimeout(
                bridge.connect(),
                60000,
                'WalletConnect approval timed out. Open Terra Station Mobile, approve the connection, then try again.'
            );
            this.currentWallet = bridge;
            this.currentAddress = result.address;
            this.currentWalletType = result.type || 'terra-walletconnect';

            return {
                type: this.currentWalletType,
                address: this.currentAddress,
                wallet: bridge,
                name: result.name || 'Terra Station'
            };
        } catch (error) {
            const legacyType = this.getLegacyWalletType();
            const shouldFallback = legacyType && !/rejected|denied|timed out|timeout/i.test(error.message || '');

            if (!shouldFallback) {
                if (/timed out|timeout/i.test(error.message || '') && typeof bridge.disconnect === 'function') {
                    bridge.disconnect();
                }
                throw error;
            }

            console.warn('Terra wallet bridge failed, retrying legacy injected wallet:', error);
            this.currentWalletType = null;

            switch (legacyType) {
                case 'terra-station':
                    return await this.connectTerraStation();
                case 'keplr':
                    return await this.connectKeplr();
                case 'galaxy-station':
                    return await this.connectGalaxyStation();
                default:
                    throw error;
            }
        }
    }

    async connectTerraStation() {
        await this.withTimeout(
            window.terra.connect(),
            30000,
            'Terra Station approval timed out. Open your wallet, approve the connection, then try again.'
        );
        this.currentWallet = window.terra;
        this.currentAddress = window.terra.address;
        this.currentWalletType = 'terra-station';
        
        return {
            type: 'terra-station',
            address: this.currentAddress,
            wallet: this.currentWallet
        };
    }

    async connectKeplr() {
        await this.withTimeout(
            window.keplr.enable('columbus-5'),
            30000,
            'Keplr approval timed out. Open Keplr, approve Terra Classic, then try again.'
        );
        const offlineKey = window.keplr.getKey('columbus-5');
        const key = await offlineKey;
        
        this.currentAddress = key.bech32Address;
        this.currentWalletType = 'keplr';
        
        return {
            type: 'keplr',
            address: this.currentAddress,
            wallet: window.keplr
        };
    }

    async connectGalaxyStation() {
        await this.withTimeout(
            window.galaxyStation.connect(),
            30000,
            'Galaxy Station approval timed out. Open Galaxy Station, approve the connection, then try again.'
        );
        this.currentWallet = window.galaxyStation;
        this.currentAddress = window.galaxyStation.address;
        this.currentWalletType = 'galaxy-station';
        
        return {
            type: 'galaxy-station',
            address: this.currentAddress,
            wallet: this.currentWallet
        };
    }

    async disconnect() {
        if (this.currentWallet && typeof this.currentWallet.disconnect === 'function') {
            this.currentWallet.disconnect();
        }

        this.currentWallet = null;
        this.currentAddress = null;
        this.currentWalletType = null;
    }

    isConnected() {
        return this.currentAddress !== null;
    }

    getAddress() {
        return this.currentAddress;
    }

    formatAddress(address) {
        if (!address) return '';
        return address.substring(0, 10) + '...' + address.substring(address.length - 6);
    }

    async signAndBroadcast(msgs, memo = '') {
        if (!this.currentWallet) {
            throw new Error('Wallet not connected');
        }

        const walletType = this.currentWalletType || this.getWalletType();

        if (this.currentWallet === this.getBridge()) {
            throw new Error('This wallet connection only supports contract execution from the current app flow.');
        }

        switch (walletType) {
            case 'terra-station':
                return await this.currentWallet.sign({
                    chainID: 'columbus-5',
                    msgs: msgs,
                    memo: memo
                });
            case 'keplr':
                return await this.currentWallet.signAndBroadcast(
                    'columbus-5',
                    msgs,
                    'auto',
                    memo
                );
            case 'galaxy-station':
                return await this.currentWallet.sign({
                    msgs: msgs,
                    memo: memo
                });
            default:
                throw new Error('Unsupported wallet');
        }
    }

    async sendToken(toAddress, amount, denom = 'uluna', memo = '') {
        const msg = {
            type: 'cosmos-sdk/MsgSend',
            value: {
                from_address: this.currentAddress,
                to_address: toAddress,
                amount: [{
                    denom: denom,
                    amount: amount.toString()
                }]
            }
        };

        return await this.signAndBroadcast([msg], memo);
    }

    async executeContract(contractAddress, executeMsg, funds = [], memo = '') {
        if (!this.currentAddress) {
            throw new Error('Wallet not connected');
        }

        const walletType = this.currentWalletType || this.getWalletType();

        if (this.currentWallet === this.getBridge() && typeof this.currentWallet.executeContract === 'function') {
            return await this.currentWallet.executeContract(contractAddress, executeMsg, funds, memo);
        }

        const stationMsg = {
            wasm: {
                execute: {
                    contract_addr: contractAddress,
                    msg: btoa(JSON.stringify(executeMsg)),
                    funds
                }
            }
        };

        if (walletType === 'keplr') {
            const aminoMsg = {
                type: 'wasm/MsgExecuteContract',
                value: {
                    sender: this.currentAddress,
                    contract: contractAddress,
                    execute_msg: executeMsg,
                    coins: funds
                }
            };

            try {
                return await this.currentWallet.signAndBroadcast(
                    'columbus-5',
                    [aminoMsg],
                    'auto',
                    memo
                );
            } catch (error) {
                console.warn('Keplr amino execute failed, retrying with station-style message', error);
                return await this.currentWallet.signAndBroadcast(
                    'columbus-5',
                    [stationMsg],
                    'auto',
                    memo
                );
            }
        }

        return await this.signAndBroadcast([stationMsg], memo);
    }
}

const walletConnector = new WalletConnector();

window.walletConnector = walletConnector;

function showWalletModal() {
    const modal = document.getElementById('walletModal');
    if (modal) modal.classList.add('active');
}

function hideWalletModal() {
    const modal = document.getElementById('walletModal');
    if (modal) modal.classList.remove('active');
}

async function connectWalletForLogin() {
    const btn = document.getElementById('connectWalletBtn');
    const statusEl = document.getElementById('walletStatus');
    
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Connecting...';
    
    try {
        const result = await walletConnector.connect();
        
        if (result.address) {
            statusEl.classList.add('connected');
            statusEl.innerHTML = `<i class="fas fa-check-circle"></i> ${walletConnector.formatAddress(result.address)}`;
            
            document.getElementById('walletAddress').value = result.address;
            document.getElementById('walletAddress').disabled = true;
            
            btn.innerHTML = `<i class="fas fa-${getWalletIcon(result.type)}"></i> ${getWalletName(result.type)} Connected`;
            btn.disabled = true;
            
            document.getElementById('walletType').value = result.type;
            
            HiveTask.showToast('success', 'Wallet Connected', 'Your wallet is connected!');
        }
    } catch (error) {
        console.error('Wallet error:', error);
        HiveTask.showToast('error', 'Connection Failed', error.message);
        btn.innerHTML = '<i class="fas fa-plug"></i> Connect Wallet';
        btn.disabled = false;
    }
}

function getWalletName(type) {
    switch (type) {
        case 'terra-bridge': return 'Terra Station';
        case 'terra-walletconnect': return 'Terra Station Mobile';
        case 'terra-station': return 'Terra Station';
        case 'keplr': return 'Keplr';
        case 'galaxy-station': return 'Galaxy Station';
        default: return 'Wallet';
    }
}

function getWalletIcon(type) {
    switch (type) {
        case 'terra-bridge': return 'leaf';
        case 'terra-walletconnect': return 'mobile-alt';
        case 'terra-station': return 'leaf';
        case 'keplr': return 'key';
        case 'galaxy-station': return 'galaxy';
        default: return 'wallet';
    }
}

function detectInstalledWallets() {
    const wallets = [];
    const bridgeWallet = { type: 'terra-bridge', name: 'Terra Station Mobile / WalletConnect', icon: 'mobile-alt' };

    if (window.terra) wallets.push({ type: 'terra-station', name: 'Terra Station', icon: 'leaf' });
    if (window.galaxyStation) wallets.push({ type: 'galaxy-station', name: 'Galaxy Station', icon: 'globe' });
    if (window.keplr) wallets.push({ type: 'keplr', name: 'Keplr', icon: 'key' });
    if (walletConnector.canUseBridge()) wallets.push(bridgeWallet);

    return wallets;
}

