# STAKING REWARD POLICY V1

## Goal

`NECT` staking rewards should support long-term alignment without turning the token into a high-inflation farming loop.

The core rule is simple:

- each epoch has a total `NECT` budget
- a fixed share of that budget goes to active lockers
- the remaining share goes to quest/referral contribution

## Default Split

Recommended launch default:

- `Quest Share`: `80%`
- `Staker Share`: `20%`

Config equivalent:

- `STAKING_REWARD_SHARE_BPS=2000`

This means:

- if an epoch budget is `1,000 NECT`
- `800 NECT` goes to contribution rewards
- `200 NECT` goes to active lockers

## How Staker Rewards Are Split

Staker rewards should not be divided only by raw token amount.

They should be divided by `lock power`.

### Lock Power Formula

`lock power = locked amount x multiplier`

Suggested multiplier bands:

- `3 months`: `1.2x`
- `6 months`: `1.5x`
- `12 months`: `2.0x`

This keeps longer commitments more valuable than short-term parking.

## Recommended Share Bands

Use the platform stage and active locker depth to choose the share.

### Conservative Launch

- `Staker Share`: `15%`
- Use when the platform is very early and quest growth matters more than lock yield.

### Balanced Launch

- `Staker Share`: `20%`
- Recommended default for soft launch and early production.

### Mature Growth Mode

- `Staker Share`: `25%`
- Use only after active lockers and real quest demand are both healthy.

Do not exceed `30%` without a strong revenue-backed reason.

## Adjustment Rules

### Increase the staker share when:

- there are at least `10-20` real active lockers
- quest participation is already healthy
- you want stronger long-term alignment
- part of the reward budget is supported by platform revenue

### Decrease the staker share when:

- only a few wallets dominate lock power
- quest growth is still weak
- early launch needs stronger user acquisition
- unlock pressure starts to build

## Recommended Operating Thresholds

Suggested policy:

- fewer than `10` active lockers: `15%`
- `10-50` active lockers: `20%`
- more than `50` active lockers with healthy quest flow: `25%`

## Example Epoch Budgets

### Example A: `1,000 NECT` Epoch

- `15%` staker share: `150 NECT`
- `20%` staker share: `200 NECT`
- `25%` staker share: `250 NECT`

### Example B: `5,000 NECT` Epoch

- `15%` staker share: `750 NECT`
- `20%` staker share: `1,000 NECT`
- `25%` staker share: `1,250 NECT`

### Example C: `10,000 NECT` Epoch

- `15%` staker share: `1,500 NECT`
- `20%` staker share: `2,000 NECT`
- `25%` staker share: `2,500 NECT`

## Example User Reward Math

Assume:

- epoch budget: `5,000 NECT`
- staker share: `20%`
- total staker pool: `1,000 NECT`
- total active lock power: `100,000`

### User with `2,000` lock power

- reward share = `2,000 / 100,000 = 2%`
- epoch staker reward = `20 NECT`

### User with `10,000` lock power

- reward share = `10,000 / 100,000 = 10%`
- epoch staker reward = `100 NECT`

## Launch Recommendation

For the current soft-launch phase:

- keep `STAKING_REWARD_SHARE_BPS=2000`
- keep claim split at `30% liquid / 70% locked`
- increase only after at least two healthy epochs and a broader active locker base

## Important Production Note

Do not enable full production epoch submission until the redeployed `locker` and `rewards escrow` contracts are live and verified.

Current reason:

- the original deployed claim-to-lock path attributes reward-claim locks to the escrow contract instead of the user wallet

That issue must be fixed before staker rewards can be trusted in production.
