/**
 * Nectar Hive Task - Configuration
 * ================================
 */

const SUPABASE_URL = 'https://lwdtkncjweuhrdkrvfez.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx3ZHRrbmNqd2V1aHJka3J2ZmV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ3OTczMjEsImV4cCI6MjA5MDM3MzMyMX0.KwRBAauKb_mWw4X8qUtqvArJfr9nZYhoSJw3rAuAs-s';

const TERRA_CHAIN_ID = 'columbus-5';
const TERRA_LCD_URL = 'https://lcd.terra-classic.hexxagon.io';
const NECT_TOKEN_SYMBOL = 'NECT';
const NECT_TOKEN_ADDRESS = 'terra1thnzsf2487z6z7d5c4k9dnnec72pnmkt40npcprkf9y0gnxm9szsqd8mjf';
const NECT_LOCKER_ADDRESS = 'terra1hm5z5p2cks0lv8kt5sampgzzz3l9d4x33pgyxcvdwte6sstcqsnqw29vg7';
const NECT_REWARDS_ESCROW_ADDRESS = 'terra1z350drvtz33k3dcpkgcz2xuerl5p5dy8ud0zjyns796xuq7t9fjs2dx3sk';
const CONTEST_ENTRY_FEE_PERCENT = 2;

const APP_CONFIG = {
    name: 'Nectar Hive Task',
    version: '3.0.0',
    referralBonus: 10,
    welcomeBonus: 100,
    stakingRewardShareBps: 2000,
    adminEmail: 'admin@hivetasks.com',
    defaultClaimSplit: {
        liquidBps: 3000,
        lockedBps: 7000
    },
    lockOptions: [
        { seconds: 7776000, label: '3 Months', multiplierLabel: '1.2x' },
        { seconds: 15552000, label: '6 Months', multiplierLabel: '1.5x' },
        { seconds: 31536000, label: '12 Months', multiplierLabel: '2.0x' }
    ],
    theme: {
        primaryColor: '#8b5cf6',
        secondaryColor: '#06b6d4',
        accentColor: '#f59e0b'
    }
};

const IS_DEMO_MODE = false;
const API_BASE = IS_DEMO_MODE ? '' : '/api';
const IS_LOCAL_STATIC_PREVIEW = ['127.0.0.1', 'localhost'].includes(window.location.hostname)
    && ['8080', '3000', '5500'].includes(window.location.port);
const CLAIM_API_BASE = window.CLAIM_API_BASE_OVERRIDE || (
    window.location.protocol === 'file:' || IS_LOCAL_STATIC_PREVIEW
        ? 'http://127.0.0.1:8787'
        : '/api'
);

if (IS_DEMO_MODE) {
    console.log('%cDemo mode enabled', 'color: #f59e0b; font-weight: bold;');
} else {
    console.log('%cProduction mode enabled', 'color: #10b981; font-weight: bold;');
}

const supabaseFetch = async (endpoint, options = {}) => {
    if (IS_DEMO_MODE) return null;

    const url = `${SUPABASE_URL}/rest/v1/${endpoint}`;
    const headers = {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        ...options.headers
    };

    try {
        const response = await fetch(url, {
            ...options,
            headers
        });

        const text = await response.text();
        let data;
        try {
            data = text ? JSON.parse(text) : null;
        } catch {
            data = text;
        }

        if (!response.ok) {
            throw new Error(data?.message || data?.error?.message || `API Error: ${response.status}`);
        }

        return data;
    } catch (error) {
        console.error('Supabase fetch error:', error);
        throw error;
    }
};

window.APP_CONFIG = APP_CONFIG;
window.SUPABASE_URL = SUPABASE_URL;
window.SUPABASE_ANON_KEY = SUPABASE_ANON_KEY;
window.IS_DEMO_MODE = IS_DEMO_MODE;
window.API_BASE = API_BASE;
window.CLAIM_API_BASE = CLAIM_API_BASE;
window.NECT_TOKEN_SYMBOL = NECT_TOKEN_SYMBOL;
window.TERRA_CHAIN_ID = TERRA_CHAIN_ID;
window.TERRA_LCD_URL = TERRA_LCD_URL;
window.NECT_TOKEN_ADDRESS = NECT_TOKEN_ADDRESS;
window.NECT_LOCKER_ADDRESS = NECT_LOCKER_ADDRESS;
window.NECT_REWARDS_ESCROW_ADDRESS = NECT_REWARDS_ESCROW_ADDRESS;
window.CONTEST_ENTRY_FEE_PERCENT = CONTEST_ENTRY_FEE_PERCENT;
window.supabaseFetch = supabaseFetch;
