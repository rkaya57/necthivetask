// Terra Classic wallet helpers
// Generic chain and CW20 read helpers used by Nectar pages.

const TERRA_CONFIG = {
    mainnet: {
        chainID: 'columbus-5',
        chainName: 'Terra Classic',
        coinType: 330,
        denom: 'uluna',
        coinDenom: 'LUNC',
        bech32PrefixAccAddr: 'terra',
        rpc: 'https://terra-classic-rpc.publicnode.com',
        rest: 'https://lcd.terra-classic.hexxagon.io',
        faucet: ''
    },
    testnet: {
        chainID: 'rebel-2',
        chainName: 'Terra Classic Testnet',
        coinType: 330,
        denom: 'uluna',
        coinDenom: 'LUNC',
        bech32PrefixAccAddr: 'terra',
        rpc: 'https://rebel-rpc.terra-classic.io',
        rest: 'https://rebel-lcd.terra-classic.io',
        faucet: ''
    }
};

class TerraWallet {
    constructor(config = TERRA_CONFIG.mainnet) {
        this.config = config;
        this.wallet = null;
        this.address = null;
        this.connected = false;
    }

    async connect() {
        if (typeof window.terra === 'undefined') {
            throw new Error('Terra Station Wallet not installed. Please install Terra Station extension.');
        }

        const terra = window.terra;
        await terra.connect(this.config.chainName);
        this.wallet = terra;
        this.address = terra.address;
        this.connected = true;
        return this.address;
    }

    async disconnect() {
        if (this.wallet) {
            this.wallet.disconnect();
            this.wallet = null;
            this.address = null;
            this.connected = false;
        }
    }

    isConnected() {
        return this.connected && this.address !== null;
    }

    getAddress() {
        return this.address;
    }

    async getBalance() {
        if (!this.isConnected()) {
            throw new Error('Wallet not connected');
        }

        try {
            const response = await fetch(`${this.config.rest}/bank/balances/${this.address}`);
            const data = await response.json();
            const nativeBalance = data.result?.find((b) => b.denom === this.config.denom);
            return nativeBalance ? parseInt(nativeBalance.amount, 10) / 1000000 : 0;
        } catch (error) {
            console.error('Failed to get balance:', error);
            return 0;
        }
    }

    async signAndBroadcast(msgs, memo = '') {
        if (!this.isConnected()) {
            throw new Error('Wallet not connected');
        }

        return this.wallet.sign({
            chainID: this.config.chainID,
            msgs,
            memo
        });
    }

    validateAddress(address) {
        try {
            return address.startsWith(this.config.bech32PrefixAccAddr) && address.length >= 44;
        } catch {
            return false;
        }
    }
}

class NectReadApi {
    constructor(contractAddress, terraWallet) {
        this.contractAddress = contractAddress;
        this.terra = terraWallet;
    }

    async smartQuery(query) {
        const encoded = btoa(JSON.stringify(query));
        const response = await fetch(
            `${this.terra.config.rest}/wasm/v1/contract/${this.contractAddress}/smart/${encoded}`
        );
        const data = await response.json();
        return data.data || null;
    }

    async queryBalance(userAddress) {
        try {
            const data = await this.smartQuery({
                balance: {
                    address: userAddress
                }
            });
            return parseInt(data?.balance || '0', 10) / 1000000;
        } catch (error) {
            console.error('NECT balance query failed:', error);
            return 0;
        }
    }

    async queryConfig() {
        try {
            return await this.smartQuery({ config: {} });
        } catch (error) {
            console.error('Contract config query failed:', error);
            return null;
        }
    }
}

window.TerraWallet = TerraWallet;
window.NectReadApi = NectReadApi;
