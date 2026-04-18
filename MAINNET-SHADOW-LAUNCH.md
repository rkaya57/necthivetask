# Mainnet Shadow Launch

This checklist is for deploying `NECT` directly on Terra Classic mainnet (`columbus-5`) while minimizing irreversible mistakes.

## Goal

Deploy to mainnet first, but do not open the product publicly until:

- SQL migration is applied
- contracts are instantiated
- env vars are updated
- claim API is healthy
- one controlled epoch is processed successfully
- one controlled wallet completes a real claim

This is a "shadow launch" on mainnet.

## 1. Required Inputs

Before touching mainnet, prepare:

- deployer wallet with gas
- multisig admin wallet
- treasury wallet
- buyback wallet
- final CW20 metadata
- final initial balances
- final bps values
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_DB_URL`
- final `NECT_REWARDS_ESCROW_ADDRESS` after deployment

## 2. Mainnet Network Values

Use:

- chain id: `columbus-5`
- LCD / RPC from a Terra Classic provider you trust

Reference hubs:

- [Terra Classic ecosystem hub](https://terra-classic.io/)
- [classic-terra/core](https://github.com/classic-terra/core)

## 3. Mainnet-First Safe Strategy

Do not do a public launch immediately.

Recommended path:

1. apply `supabase-schema-v2.sql`
2. deploy all contracts to `columbus-5`
3. keep `EPOCH_DRY_RUN=true`
4. keep UI private or admin-only
5. fund contracts and treasury with minimal controlled balances
6. create one tiny internal epoch
7. write one tiny allocation to one internal wallet
8. execute one real claim on mainnet
9. verify locker position, escrow state, and DB sync
10. only then switch to public rollout

## 4. Deployment Order

1. `nect-token`
2. `nect-locker`
3. `nect-rewards-escrow`
4. `nect-vesting`
5. `nect-treasury-controller`

## 5. Commands

### 5.1 Apply schema

```powershell
$env:SUPABASE_DB_URL="postgresql://..."
powershell -ExecutionPolicy Bypass -File C:\ustc-hive-task\api\apply-schema.ps1
```

### 5.2 Build contracts

```powershell
powershell -ExecutionPolicy Bypass -File C:\ustc-hive-task\contracts\build-contracts.ps1
```

### 5.3 Generate manifests

```powershell
node C:\ustc-hive-task\contracts\deploy\generate-manifest.js C:\path\to\mainnet-config.json C:\ustc-hive-task\contracts\deploy\generated
```

### 5.4 Store wasm

```powershell
terrad tx wasm store C:\ustc-hive-task\contracts\artifacts\nect_token.wasm --from deployer --chain-id columbus-5 --node <rpc> --gas auto --gas-adjustment 1.5 --fees 50000uluna -y
terrad tx wasm store C:\ustc-hive-task\contracts\artifacts\nect_locker.wasm --from deployer --chain-id columbus-5 --node <rpc> --gas auto --gas-adjustment 1.5 --fees 50000uluna -y
terrad tx wasm store C:\ustc-hive-task\contracts\artifacts\nect_rewards_escrow.wasm --from deployer --chain-id columbus-5 --node <rpc> --gas auto --gas-adjustment 1.5 --fees 50000uluna -y
terrad tx wasm store C:\ustc-hive-task\contracts\artifacts\nect_vesting.wasm --from deployer --chain-id columbus-5 --node <rpc> --gas auto --gas-adjustment 1.5 --fees 50000uluna -y
terrad tx wasm store C:\ustc-hive-task\contracts\artifacts\nect_treasury_controller.wasm --from deployer --chain-id columbus-5 --node <rpc> --gas auto --gas-adjustment 1.5 --fees 50000uluna -y
```

### 5.5 Instantiate

```powershell
terrad tx wasm instantiate <CODE_ID> "$(Get-Content C:\ustc-hive-task\contracts\deploy\generated\nect-token.instantiate.json -Raw)" --label "nect-token-mainnet" --admin <MULTISIG> --from deployer --chain-id columbus-5 --node <rpc> --gas auto --gas-adjustment 1.5 --fees 50000uluna -y
```

Repeat in dependency order for:

- `nect-locker`
- `nect-rewards-escrow`
- `nect-vesting`
- `nect-treasury-controller`

After each instantiate, update:

- [deployment-record.template.json](C:/ustc-hive-task/contracts/deploy/deployment-record.template.json)
- [api/.env.example](C:/ustc-hive-task/api/.env.example) equivalent live `.env`
- generated manifests if token / locker addresses were placeholders

## 6. Runtime Bring-Up

### 6.1 Fill env

In `C:\ustc-hive-task\api\.env` set:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_DB_URL`
- `TERRA_LCD_URL`
- `TERRA_CHAIN_ID=columbus-5`
- `TERRA_ADMIN_MNEMONIC`
- `NECT_REWARDS_ESCROW_ADDRESS`
- `CLAIM_API_PORT`
- `EPOCH_DRY_RUN=true`

### 6.2 Run checks

```powershell
cd C:\ustc-hive-task\api
npm install
npm run preflight
```

Expected:

- no missing table errors
- no missing rewards escrow address error

### 6.3 Start claim API

```powershell
cd C:\ustc-hive-task\api
npm run claim:api
```

### 6.4 Smoke test

In a second terminal:

```powershell
cd C:\ustc-hive-task\api
npm run smoke
```

Expected:

- claim API health ok
- epoch query ok
- allocation query ok
- rewards escrow contract query ok

## 7. Controlled Mainnet Claim

Before public release:

1. create one internal profile
2. assign one internal wallet
3. create one epoch
4. write one tiny allocation
5. claim from that wallet
6. confirm:
   - escrow marks allocation claimed
   - locker creates lock position
   - Supabase sync marks row claimed
   - UI shows the result correctly

Only after this should you:

- disable private access restrictions
- publish frontend updates
- switch worker schedules to production cadence

## 8. Hard Rules

- do not fund full treasury before controlled claim succeeds
- do not publish token addresses before contract wiring is verified
- do not set public campaign budgets before claim sync works
- do not switch `EPOCH_DRY_RUN=false` until the shadow launch passes

## 9. Public Go-Live

After shadow launch success:

1. set final production env values
2. confirm multisig ownership
3. confirm treasury balances
4. set `EPOCH_DRY_RUN=false`
5. open frontend to users
6. monitor first epoch closely
