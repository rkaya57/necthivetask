# Nectar (NECT) Contract Specs v1

## 1. Purpose

This document defines the first smart contract specification set for `Nectar (NECT)` on `Terra Classic`.

The token model is now fixed:

- token standard: `CW20`
- chain: `Terra Classic`
- reward engine: off-chain task verification + on-chain claim settlement
- anti-dump design: split claims into liquid and locked portions

## 2. Contract Set

The recommended v1 contract package is:

1. `nect-token`
2. `nect-locker`
3. `nect-rewards-escrow`
4. `nect-vesting`
5. `nect-treasury-controller`

Governance can wait until later.

Optional later contract:

6. `nect-governance-lite`

## 3. Contract Roles Overview

| Contract | Role | Required in v1 |
|---|---|---|
| `nect-token` | CW20 token contract | yes |
| `nect-locker` | user locks, multiplier weight, unlocks | yes |
| `nect-rewards-escrow` | epoch allocations and user claims | yes |
| `nect-vesting` | team and partner vesting | yes |
| `nect-treasury-controller` | protocol fee routing and treasury accounting | yes |
| `nect-governance-lite` | voting and signaling | later |

## 4. Shared Design Rules

All contracts should follow these v1 rules:

- no hidden admin drains
- no unlimited public mint
- explicit authorization checks
- event attributes for all critical state transitions
- query endpoints for full UI visibility
- all numeric values use integers in smallest token unit
- time-based state uses chain time or block timestamp rules only

## 5. `nect-token`

### 5.1 Purpose

`nect-token` is the main CW20 token contract.

It defines:

- token name
- symbol
- decimals
- supply behavior
- burn behavior
- minter permissions if used

### 5.2 v1 Recommendation

Recommended metadata:

- name: `Nectar`
- symbol: `NECT`
- decimals: `6`

Recommended supply policy:

- fixed max supply: `100,000,000 NECT`
- either:
  - mint full supply at initialization to treasury-controlled addresses, or
  - mint in controlled batches through a restricted minter role

Safer v1 default:

- mint full supply at initialization
- allocate to treasury, vesting, liquidity, and ecosystem reserve addresses
- remove or tightly restrict minter power after setup

### 5.3 Instantiate Fields

Suggested instantiate message:

```json
{
  "name": "Nectar",
  "symbol": "NECT",
  "decimals": 6,
  "initial_balances": [],
  "mint": {
    "minter": "terra1...",
    "cap": "100000000000000"
  },
  "marketing": null
}
```

Note:

- `100,000,000 * 10^6 = 100000000000000`

### 5.4 Execute Surface

Expected CW20 execute messages:

- `transfer`
- `send`
- `burn`
- `increase_allowance`
- `decrease_allowance`
- `transfer_from`
- `send_from`
- `burn_from`
- `mint` if enabled

### 5.5 Query Surface

Expected CW20 query messages:

- `balance`
- `token_info`
- `minter`
- `allowance`
- `all_accounts` if supported

### 5.6 Important Rules

- `mint` must never be publicly accessible
- if mint stays enabled, only treasury controller or authorized distributor may mint
- if full supply is pre-minted, emissions are accounting-led distributions, not inflation

## 6. `nect-locker`

### 6.1 Purpose

`nect-locker` manages user lock positions.

It is the core retention contract.

It should:

- accept `NECT`
- create lock positions
- allow lock extension
- allow lock increase
- track user lock power
- release unlocked tokens when mature

### 6.2 Main Use Cases

- users lock tokens for reward multipliers
- users lock tokens for premium quest access
- users lock tokens for referral boosts
- the rewards escrow routes locked claim portions into this contract

### 6.3 State

Suggested state items:

- `config`
- `position_count`
- `positions_by_id`
- `positions_by_owner`
- `tier_table`

Suggested `config` fields:

- `owner`
- `token_address`
- `rewards_escrow_address`
- `treasury_controller_address`
- `allowed_lock_periods`
- `paused`

Suggested lock position fields:

- `id`
- `owner`
- `amount`
- `start_time`
- `end_time`
- `lock_period_seconds`
- `multiplier_bps`
- `status`
- `source`

Suggested `source` values:

- `manual`
- `reward_claim`
- `team`
- `partner`

### 6.4 Execute Messages

Suggested execute messages:

```json
{
  "receive": {}
}
```

Used with CW20 `send` to create or add to a lock.

Embedded receive hooks:

```json
{
  "create_lock": {
    "duration_seconds": 7776000
  }
}
```

```json
{
  "increase_lock": {
    "position_id": 12
  }
}
```

Direct execute messages:

```json
{
  "extend_lock": {
    "position_id": 12,
    "new_duration_seconds": 15552000
  }
}
```

```json
{
  "unlock": {
    "position_id": 12
  }
}
```

```json
{
  "pause": {}
}
```

```json
{
  "unpause": {}
}
```

### 6.5 Query Messages

Suggested queries:

```json
{
  "config": {}
}
```

```json
{
  "position": {
    "position_id": 12
  }
}
```

```json
{
  "positions_by_owner": {
    "owner": "terra1...",
    "start_after": null,
    "limit": 20
  }
}
```

```json
{
  "lock_power": {
    "owner": "terra1..."
  }
}
```

```json
{
  "tier_status": {
    "owner": "terra1..."
  }
}
```

### 6.6 Business Rules

- only approved lock durations allowed
- no early unlock in v1
- expired locks require explicit `unlock`
- lock power may be based on:
  - amount only
  - amount * duration multiplier

Recommended v1:

- lock power = `amount * multiplier_bps / 10000`

### 6.7 Event Attributes

Recommended events:

- `create_lock`
- `increase_lock`
- `extend_lock`
- `unlock`

Useful attributes:

- `owner`
- `position_id`
- `amount`
- `duration_seconds`
- `multiplier_bps`

## 7. `nect-rewards-escrow`

### 7.1 Purpose

`nect-rewards-escrow` settles epoch rewards.

It is the bridge between:

- off-chain HP accounting
- on-chain NECT claims

### 7.2 Responsibilities

- receive batch reward allocations
- store per-user claimable rewards by epoch
- split claims into liquid and locked components
- send liquid rewards directly to the user
- route locked rewards to `nect-locker`

### 7.3 State

Suggested state items:

- `config`
- `current_epoch`
- `epoch_info`
- `user_epoch_allocations`
- `claimed_index`

Suggested config fields:

- `owner`
- `token_address`
- `locker_address`
- `epoch_signer` or `epoch_submitter`
- `default_liquid_bps`
- `default_locked_bps`
- `paused`

Suggested epoch record:

- `epoch_id`
- `start_time`
- `end_time`
- `total_allocated`
- `status`
- `metadata_hash`

Suggested user allocation record:

- `epoch_id`
- `user`
- `total_amount`
- `liquid_amount`
- `locked_amount`
- `claimed`
- `lock_option_seconds`
- `multiplier_bps`

### 7.4 Execute Messages

Admin or backend authorized:

```json
{
  "create_epoch": {
    "epoch_id": 14,
    "start_time": 1710000000,
    "end_time": 1710604800,
    "metadata_hash": "..."
  }
}
```

```json
{
  "batch_set_allocations": {
    "epoch_id": 14,
    "allocations": [
      {
        "user": "terra1...",
        "total_amount": "1200000000",
        "lock_option_seconds": 15552000,
        "multiplier_bps": 15000
      }
    ]
  }
}
```

User-side:

```json
{
  "claim": {
    "epoch_id": 14
  }
}
```

Optional:

```json
{
  "claim_many": {
    "epoch_ids": [12, 13, 14]
  }
}
```

Control:

```json
{
  "update_split": {
    "liquid_bps": 3000,
    "locked_bps": 7000
  }
}
```

### 7.5 Query Messages

Suggested queries:

```json
{
  "config": {}
}
```

```json
{
  "epoch": {
    "epoch_id": 14
  }
}
```

```json
{
  "allocation": {
    "epoch_id": 14,
    "user": "terra1..."
  }
}
```

```json
{
  "claimable_epochs": {
    "user": "terra1...",
    "start_after": null,
    "limit": 20
  }
}
```

```json
{
  "pending_total": {
    "user": "terra1..."
  }
}
```

### 7.6 Claim Logic

On claim:

1. fetch user allocation
2. verify not claimed
3. calculate liquid amount
4. calculate locked amount
5. send liquid `NECT` to user
6. send locked `NECT` to `nect-locker` with `create_lock` hook
7. mark allocation as claimed

### 7.7 Business Rules

- epoch allocations are append-only once finalized
- user cannot claim the same epoch twice
- backend cannot overwrite already claimed records
- contract should support proofs or metadata hash references for auditability

## 8. `nect-vesting`

### 8.1 Purpose

`nect-vesting` manages time-based vesting for:

- team
- advisors
- partners
- selected treasury commitments if needed

### 8.2 State

Suggested state:

- `config`
- `schedules_by_id`
- `schedules_by_beneficiary`
- `schedule_count`

Suggested schedule fields:

- `id`
- `beneficiary`
- `category`
- `total_amount`
- `claimed_amount`
- `start_time`
- `cliff_time`
- `end_time`
- `revocable`
- `revoked`

### 8.3 Execute Messages

Admin-side:

```json
{
  "create_schedule": {
    "beneficiary": "terra1...",
    "category": "team",
    "total_amount": "12000000000",
    "start_time": 1710000000,
    "cliff_time": 1741536000,
    "end_time": 1804608000,
    "revocable": false
  }
}
```

User-side:

```json
{
  "claim_vested": {
    "schedule_id": 7
  }
}
```

Optional admin-side if revocable schedules exist:

```json
{
  "revoke": {
    "schedule_id": 9
  }
}
```

### 8.4 Query Messages

```json
{
  "schedule": {
    "schedule_id": 7
  }
}
```

```json
{
  "schedules_by_beneficiary": {
    "beneficiary": "terra1...",
    "start_after": null,
    "limit": 20
  }
}
```

```json
{
  "claimable_vested": {
    "beneficiary": "terra1..."
  }
}
```

### 8.5 Business Rules

- cliff means zero claim before cliff time
- after cliff, vesting becomes linear
- fully claimed schedules remain queryable
- revoked schedules must preserve historical accounting

## 9. `nect-treasury-controller`

### 9.1 Purpose

`nect-treasury-controller` manages protocol-side fee accounting.

This contract is not the entire treasury.

It is the policy and routing layer for v1.

### 9.2 Responsibilities

- accept protocol fee deposits
- split fees into treasury, buyback reserve, and burn allocation
- emit accounting events
- authorize treasury releases if designed that way

### 9.3 State

Suggested state:

- `config`
- `fee_totals`
- `fee_records`
- `release_records`

Suggested config fields:

- `owner`
- `token_address`
- `treasury_wallet`
- `buyback_wallet`
- `burn_wallet`
- `treasury_bps`
- `buyback_bps`
- `burn_bps`
- `paused`

### 9.4 Execute Messages

Main deposit path through CW20 receive hook:

```json
{
  "receive": {}
}
```

Receive hook:

```json
{
  "deposit_fee": {
    "category": "sponsored_task",
    "reference_id": "campaign_1024"
  }
}
```

Admin updates:

```json
{
  "update_split": {
    "treasury_bps": 5000,
    "buyback_bps": 3000,
    "burn_bps": 2000
  }
}
```

Optional release action:

```json
{
  "release_treasury": {
    "amount": "500000000",
    "to": "terra1..."
  }
}
```

### 9.5 Query Messages

```json
{
  "config": {}
}
```

```json
{
  "fee_totals": {}
}
```

```json
{
  "fees_by_category": {
    "category": "sponsored_task"
  }
}
```

```json
{
  "release_history": {
    "start_after": null,
    "limit": 20
  }
}
```

### 9.6 Business Rules

- fee splits must always sum to `10000` bps
- treasury releases should be owner or multisig authorized only
- burn allocation may mean:
  - direct burn in-token
  - transfer to burn address

Recommended v1:

- direct CW20 burn when possible for the burn portion

## 10. Cross-Contract Flow

### 10.1 User Lock Flow

1. user holds `NECT`
2. user sends `NECT` to `nect-locker`
3. locker creates position
4. UI reads position and lock power

### 10.2 Reward Claim Flow

1. backend finalizes epoch
2. backend submits allocations to `nect-rewards-escrow`
3. user calls `claim`
4. escrow sends liquid portion to user
5. escrow sends locked portion to `nect-locker`
6. locker creates reward lock position

### 10.3 Sponsored Campaign Fee Flow

1. partner sends `NECT` to `nect-treasury-controller`
2. controller records category
3. contract applies split
4. treasury and accounting update

### 10.4 Vesting Flow

1. admin creates schedule
2. tokens are held by vesting contract
3. beneficiary claims vested portions over time

## 11. Access Control Model

Recommended roles:

- `owner`
- `epoch_submitter`
- `multisig`
- `paused_operator` if needed

Role recommendations by contract:

| Contract | Role Notes |
|---|---|
| `nect-token` | owner only for setup; mint disabled or highly restricted |
| `nect-locker` | user-driven, admin only for pause/config |
| `nect-rewards-escrow` | backend or signer for epoch batches |
| `nect-vesting` | owner or multisig for schedule creation |
| `nect-treasury-controller` | multisig strongly preferred |

## 12. Pause Policy

Pause should be narrow, not absolute.

Recommended behavior:

- allow admin to pause new allocations and new lock creation if needed
- do not block users from querying state
- avoid blocking rightful unlocks unless there is a severe incident

## 13. Migration Strategy

All v1 contracts should include a future migration path.

Recommendations:

- versioned state
- contract name and version via `cw2`
- migration entry points planned from day 1

Likely v2 changes later:

- governance contract integration
- reputation-weighted boosts
- partner-specific reward modules
- analytics-linked fee policies

## 14. Testing Priorities

The first required test groups should be:

### 14.1 `nect-token`

- supply cap enforcement
- mint permission checks
- burn behavior

### 14.2 `nect-locker`

- lock creation
- invalid duration rejection
- unlock timing
- lock increase and extension behavior

### 14.3 `nect-rewards-escrow`

- batch allocation
- double-claim prevention
- split correctness
- locker routing correctness

### 14.4 `nect-vesting`

- cliff enforcement
- linear vesting correctness
- overclaim prevention

### 14.5 `nect-treasury-controller`

- fee split correctness
- invalid bps rejection
- admin release authorization

## 15. Recommended Build Order

Build in this order:

1. `nect-token`
2. `nect-locker`
3. `nect-rewards-escrow`
4. `nect-vesting`
5. `nect-treasury-controller`

Reason:

- token and lock logic are foundational
- reward claims depend on the locker
- treasury logic can come after user-side flows are stable

## 16. v1 Scope Boundaries

Do not include in first release unless required:

- on-chain task verification
- referral logic on-chain
- full governance
- complex slashing or penalty logic
- dynamic emissions directly from contract formulas

Keep v1 simple:

- off-chain scoring
- on-chain settlement
- strong lock mechanics

## 17. Final Recommendation

The minimum viable v1 contract stack is:

- `nect-token`
- `nect-locker`
- `nect-rewards-escrow`
- `nect-vesting`

If time is tight, `nect-treasury-controller` can begin as a lighter accounting and routing contract, but it should still exist before major partner fee flows start.
