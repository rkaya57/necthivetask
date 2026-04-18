import { Buffer } from 'buffer';
import { firstValueFrom } from 'rxjs';
import { ConnectType, WalletController, WalletStatus } from '@terra-money/wallet-controller';
import { MsgExecuteContract } from '@terra-money/feather.js/dist/core/wasm/msgs/MsgExecuteContract';

if (!globalThis.Buffer) {
    globalThis.Buffer = Buffer;
}

const CHAIN_ID = 'columbus-5';
const LCD_URL = globalThis.TERRA_LCD_URL || 'https://lcd.terra-classic.hexxagon.io';

const MAINNET = {
    [CHAIN_ID]: {
        chainID: CHAIN_ID,
        name: 'Terra Classic',
        lcd: LCD_URL,
        gasAdjustment: 1.75,
        gasPrices: { uluna: 28.325 },
        prefix: 'terra'
    }
};

const isMobileBrowser = () => /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(navigator.userAgent);

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const normalizeError = (error) => {
    const message = error?.message || String(error || 'Wallet action failed');

    if (/User denied|User rejected|denied|reject/i.test(message)) {
        return new Error('Wallet request was rejected.');
    }

    if (/timeout/i.test(message)) {
        return new Error('Wallet request timed out. Please try again and keep Terra Station open.');
    }

    return new Error(message);
};

class NectarTerraWalletBridge {
    constructor() {
        this.controller = null;
        this.connectedWallet = null;
        this.connectedAddress = null;
        this.connectionName = null;
    }

    isAvailable() {
        return Boolean(WalletController && MsgExecuteContract);
    }

    getNetworkOptions() {
        return {
            defaultNetwork: MAINNET,
            // Terra Station WalletConnect uses 1 for mainnet. We mirror 0 to mainnet
            // because this dApp intentionally runs only on Terra Classic mainnet.
            walletConnectChainIds: {
                0: MAINNET,
                1: MAINNET
            },
            waitingChromeExtensionInstallCheck: 900,
            selectConnection: async (connections) => {
                const preferred = this.pickConnection(connections);
                return preferred ? [preferred.type, preferred.identifier] : null;
            },
            selectExtension: async (extensions) => {
                if (!Array.isArray(extensions) || extensions.length === 0) return null;
                return extensions.find(item => /terra|station/i.test(item.name || item.identifier || '')) || extensions[0];
            }
        };
    }

    getController() {
        if (!this.controller) {
            this.controller = new WalletController(this.getNetworkOptions());
        }
        return this.controller;
    }

    pickConnection(connections) {
        const safeConnections = Array.isArray(connections) ? connections : [];

        if (isMobileBrowser()) {
            return (
                safeConnections.find(item => item.type === ConnectType.WALLETCONNECT) ||
                safeConnections.find(item => item.type === ConnectType.EXTENSION) ||
                null
            );
        }

        return (
            safeConnections.find(item => item.type === ConnectType.EXTENSION) ||
            safeConnections.find(item => item.type === ConnectType.WALLETCONNECT) ||
            null
        );
    }

    async getAvailableConnections() {
        const controller = this.getController();
        await wait(950);
        return firstValueFrom(controller.availableConnections());
    }

    async connect(preferredType = null) {
        const controller = this.getController();

        try {
            const connections = await this.getAvailableConnections();
            const preferredConnection = preferredType
                ? connections.find(item => item.type === preferredType)
                : this.pickConnection(connections);

            if (!preferredConnection) {
                throw new Error('No Terra Station WalletConnect or extension connection is available.');
            }

            await controller.connect(preferredConnection.type, preferredConnection.identifier);
            await this.waitForConnectedWallet(controller);

            return {
                type: this.connectedWallet?.connectType === ConnectType.WALLETCONNECT
                    ? 'terra-walletconnect'
                    : 'terra-station',
                address: this.connectedAddress,
                name: this.connectionName || preferredConnection.name,
                wallet: this
            };
        } catch (error) {
            throw normalizeError(error);
        }
    }

    async waitForConnectedWallet(controller) {
        const startedAt = Date.now();

        while (Date.now() - startedAt < 120000) {
            const wallet = await firstValueFrom(controller.connectedWallet());
            const address = wallet?.addresses?.[CHAIN_ID] || Object.values(wallet?.addresses || {})[0];

            if (wallet && address) {
                this.connectedWallet = wallet;
                this.connectedAddress = address;
                this.connectionName = wallet.connection?.name || null;
                return wallet;
            }

            const state = await firstValueFrom(controller.states());
            if (state.status === WalletStatus.WALLET_NOT_CONNECTED && Date.now() - startedAt > 1500) {
                await wait(500);
            } else {
                await wait(350);
            }
        }

        throw new Error('Wallet connection timed out.');
    }

    disconnect() {
        this.controller?.disconnect();
        this.connectedWallet = null;
        this.connectedAddress = null;
        this.connectionName = null;
    }

    isConnected() {
        return Boolean(this.connectedAddress);
    }

    getAddress() {
        return this.connectedAddress;
    }

    async executeContract(contractAddress, executeMsg, funds = [], memo = '') {
        if (!this.connectedAddress) {
            await this.connect();
        }

        const msg = new MsgExecuteContract(
            this.connectedAddress,
            contractAddress,
            executeMsg,
            this.normalizeFunds(funds)
        );

        try {
            const result = await this.getController().post({
                chainID: CHAIN_ID,
                msgs: [msg],
                memo
            }, this.connectedAddress);

            return {
                ...result,
                txhash: result?.result?.txhash || result?.txhash || null,
                txHash: result?.result?.txhash || result?.txHash || null,
                walletType: this.connectedWallet?.connectType
            };
        } catch (error) {
            throw normalizeError(error);
        }
    }

    normalizeFunds(funds) {
        if (!Array.isArray(funds)) return funds || {};
        return funds.reduce((acc, coin) => {
            if (coin?.denom && coin?.amount) {
                acc[coin.denom] = String(coin.amount);
            }
            return acc;
        }, {});
    }
}

globalThis.NectarTerraWalletBridge = new NectarTerraWalletBridge();
