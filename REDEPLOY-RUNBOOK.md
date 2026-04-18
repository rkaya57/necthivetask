# NECT Redeploy Runbook

This runbook covers the safe migration path from the current mainnet lock flow to a corrected lock flow where reward-claim locks are created for the user, not for the rewards escrow contract.

## Why Redeploy Is Required

The current mainnet deployment has a claim-to-lock ownership bug:

- `NECT token`: `terra1thnzsf2487z6z7d5c4k9dnnec72pnmkt40npcprkf9y0gnxm9szsqd8mjf`
- `NECT locker`: `terra1ue25dp35p2epp8xgyxl2pupfqdmqxx2ctxy65t994mhk6cn0vhxqdj8c2x`
- `NECT rewards escrow`: `terra1a73arhyn563s8d5qvlmp0gtzu8djqe2hzdhsl87ff4rhdrmsjzys00mz0d`

Observed issue:

- the locker holds `700 NECT` from the first claim
- `positions_by_owner` for the user wallet returns no positions
- `positions_by_owner` for the rewards escrow address returns the position

That means the current `claim -> locker` hook creates the lock under the escrow address instead of the user address.

Because of that:

- claim-routed locks are not visible to the user
- staker reward accounting would be wrong
- `EPOCH_DRY_RUN=false` should not be enabled yet

## Contracts That Must Change

Only two contracts need to be redeployed:

1. `nect-locker`
2. `nect-rewards-escrow`

No redeploy is needed for:

- `nect-token`
- `nect-vesting`
- `nect-treasury-controller`

## Code-Level Fix Already Prepared

The codebase already includes the required logic changes:

- [contracts/nect-locker/src/lib.rs](C:/ustc-hive-task/contracts/nect-locker/src/lib.rs)
  - `ReceiveMsg::CreateLock` now supports `owner`
  - the locker can create a position for a beneficiary wallet instead of always using `cw20_msg.sender`

- [contracts/nect-rewards-escrow/src/lib.rs](C:/ustc-hive-task/contracts/nect-rewards-escrow/src/lib.rs)
  - reward claim sends `owner: Some(allocation.user)` inside the locker hook

## New Deployment Targets

Use these Terra Classic compatible artifacts:

- `contracts/artifacts/nect_locker_tc_roundtrip.wasm`
- `contracts/artifacts/nect_rewards_escrow_tc_roundtrip.wasm`

They can be regenerated with:

- [build-terra-classic-compatible.ps1](C:/ustc-hive-task/contracts/build-terra-classic-compatible.ps1)

Then deploy in this order:

1. new `nect-locker`
2. new `nect-rewards-escrow`

Current live redeployed addresses:

- new `NECT locker`: `terra1hm5z5p2cks0lv8kt5sampgzzz3l9d4x33pgyxcvdwte6sstcqsnqw29vg7`
- new `NECT rewards escrow`: `terra1z350drvtz33k3dcpkgcz2xuerl5p5dy8ud0zjyns796xuq7t9fjs2dx3sk`

Then update:

- [js/config.js](C:/ustc-hive-task/js/config.js)
- [api/.env](C:/ustc-hive-task/api/.env)
- [api/.env.example](C:/ustc-hive-task/api/.env.example)

## New Locker Instantiate

Use the same token and owner pattern:

```json
{
  "owner": "terra1u3w8jfkcdz257n2c5muqwpnf7fj3jxnm4y4d7m",
  "token_address": "terra1thnzsf2487z6z7d5c4k9dnnec72pnmkt40npcprkf9y0gnxm9szsqd8mjf",
  "allowed_lock_periods": [7776000, 15552000, 31536000]
}
```

## New Rewards Escrow Instantiate

Use the new locker address:

```json
{
  "owner": "terra1u3w8jfkcdz257n2c5muqwpnf7fj3jxnm4y4d7m",
  "token_address": "terra1thnzsf2487z6z7d5c4k9dnnec72pnmkt40npcprkf9y0gnxm9szsqd8mjf",
  "locker_address": "REPLACE_WITH_NEW_LOCKER",
  "epoch_submitter": "terra1mp05celms452t0k2yhpwuttamtdfykpkwj9wmc",
  "liquid_bps": 3000,
  "locked_bps": 7000
}
```

## Existing Funds and State

Current known balances:

- old rewards escrow balance: `9,000 NECT`
- old locker balance: `700 NECT`

### Old Rewards Escrow

The `9,000 NECT` in the old escrow should be moved to the new escrow after redeploy.

Recommended path:

1. verify old escrow no longer needs to serve new claims
2. use the token contract to transfer operating balance into the new escrow if the current flow allows it
3. if old escrow-controlled funds cannot be programmatically moved, keep the old escrow only for historical reads and fund the new escrow separately

### Old Locker

The `700 NECT` already trapped in the old locker belongs to the incorrect ownership path.

Recommended handling:

1. treat the old locker as legacy
2. do not use it for new claims
3. record the affected amount and wallet in operations notes
4. decide whether to compensate that amount manually from treasury or from a controlled transfer after governance/operator approval

Practical recommendation:

- compensate the affected user with `700 NECT` through the corrected system once the new locker is live
- do not wait for a complex recovery if the goal is fast launch safety

## Frontend and Backend Switch

After redeploy:

### Frontend

Update:

- [js/config.js](C:/ustc-hive-task/js/config.js)
  - `NECT_LOCKER_ADDRESS`
  - `NECT_REWARDS_ESCROW_ADDRESS`

### Backend

Update:

- [api/.env](C:/ustc-hive-task/api/.env)
  - `NECT_LOCKER_ADDRESS`
  - `NECT_REWARDS_ESCROW_ADDRESS`

Then restart:

```powershell
cd C:\ustc-hive-task\api
node claim-allocation.js
node claim-status-sync.js
node smoke-test.js
```

## Production Enable Sequence

Do not change all switches at once.

### Phase 1

- deploy new locker
- deploy new rewards escrow
- point frontend and backend to new addresses
- fund new rewards escrow with a small test amount

### Phase 2

- create one test epoch with non-zero budget
- create one test allocation
- claim from user wallet
- verify:
  - liquid NECT reaches wallet
  - `positions_by_owner(user)` shows the new lock
  - `lock_power(user)` is non-zero

### Phase 3

Only after Phase 2 passes:

- set `EPOCH_DRY_RUN=false` in [api/.env](C:/ustc-hive-task/api/.env)
- restart epoch worker services
- open the first real staker-reward epoch

## First Real Staker Epoch Parameters

Recommended first live epoch:

- `nect_budget_total`: `500000000` to `1000000000`
- `STAKING_REWARD_SHARE_BPS`: `2000`
- liquid/locked split: `3000 / 7000`

That means:

- 80% quest pool
- 20% staker pool

## Validation Checklist

Before enabling production:

- new locker query works
- new rewards escrow query works
- escrow has NECT balance
- user can manually lock from [dashboard/staking.html](C:/ustc-hive-task/dashboard/staking.html)
- user claim creates a lock under the user wallet
- `lock_power` returns non-zero for that user
- `preflight-check` passes
- `smoke-test` passes

## Current Blocker

Compatible wasm generation is now solved.

The remaining blocker is deploy wallet funding.

Current backend deploy wallet:

- `terra1mp05celms452t0k2yhpwuttamtdfykpkwj9wmc`

Observed spendable balance during verification:

- `76.5032 LUNC`

Observed minimum fees required by the node for `store code`:

- new locker: about `164.812015 LUNC`
- new rewards escrow: about `175.718394 LUNC`

So the next task is:

1. fund the deploy wallet with additional `LUNC`
2. store the two compatible artifacts
3. instantiate the new contracts
4. switch frontend and backend to the new addresses
