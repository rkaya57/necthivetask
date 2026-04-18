# Nectar (NECT) Architecture v1

## 1. Objective

This document defines the technical architecture for launching and operating `Nectar (NECT)` on `Terra Classic`.

The architecture must support:

- token launch
- long-term holding incentives
- task-based user acquisition
- controlled emissions
- off-chain task verification
- on-chain lock and reward logic

It must also avoid the common failure mode of reward tokens:

- users receive liquid tokens
- users immediately sell
- token loses utility and pricing power

## 2. Product-to-Chain Model

The platform should be split into two layers:

### 2.1 Off-Chain Layer

Used for:

- user accounts
- task creation and moderation
- proof review
- anti-fraud checks
- points accounting
- campaign analytics
- admin workflows

This layer can reuse most of the current app structure:

- frontend pages
- dashboard pages
- admin pages
- Supabase-backed data model

Relevant current files:

- [js/app.js](C:/ustc-hive-task/js/app.js)
- [js/config.js](C:/ustc-hive-task/js/config.js)
- [supabase-setup.sql](C:/ustc-hive-task/supabase-setup.sql)
- [dashboard/dashboard.html](C:/ustc-hive-task/dashboard/dashboard.html)
- [admin/withdrawals.html](C:/ustc-hive-task/admin/withdrawals.html)

### 2.2 On-Chain Layer

Used for:

- token issuance
- token transfers
- lock or stake positions
- claim logic
- vesting
- treasury controls
- governance hooks later

## 3. Terra Classic Build Direction

Development should use Terra Classic ecosystem resources from:

- [Terra Classic docs hub](https://www.terra-classic.io/docs)
- [Terra Classic ecosystem hub](https://www.terra-classic.io/)
- [classic-terra/core](https://github.com/classic-terra/core)

What these sources are useful for:

- public infrastructure discovery
- wallet support visibility
- testnet reference
- node and chain tooling

The Terra Classic ecosystem hub currently lists:

- public RPC, LCD, FCD, and gRPC providers
- wallet options such as Terra Station, Keplr, Galaxy Station, and Cosmostation
- DEX options such as Terraport and Terraswap
- a `rebel-2` testnet mention for builders

Inference for this project:

- even though Terra Classic can support different asset patterns, this project's v1 token standard is now fixed to `CW20`
- chain resources are still important for wallets, endpoints, DEX access, and deployment flow

## 4. Token Standard Decision

The token standard decision for this project is now fixed.

### 4.1 Final Decision: CW20 Token

`NECT` will launch as a `CW20` token on Terra Classic.

Reasons for choosing CW20 in v1:

- faster and more controllable first release
- easier alignment with custom claim, lock, vesting, and treasury logic
- cleaner CosmWasm-centered development workflow
- fewer moving parts while the product and reward engine are still evolving

Accepted tradeoff:

- wallet and DEX UX may need more careful integration work than a native denom setup

### 4.2 Future Optional Path

Native issuance is not the v1 target.

It can still be reconsidered later through migration, wrapping, or an ecosystem expansion strategy if that becomes valuable.

## 5. Recommended v1 Architecture

### 5.1 Final Structure

- Token layer: `CW20 NECT`
- Utility layer: CosmWasm contracts
- App layer: existing task platform, upgraded

### 5.2 Core Contracts

Recommended contract set:

1. `nect-token`
2. `nect-locker`
3. `nect-rewards-escrow`
4. `nect-vesting`
5. `nect-treasury-controller`
6. `nect-governance-lite` later

## 6. Contract Responsibilities

### 6.1 `nect-token`

Purpose:

- define and deploy the CW20 token
- hold token metadata and supply settings
- control minter permissions
- support treasury and reward distribution flows

Recommended v1 rules:

- fixed max supply aligned with tokenomics
- no public mint
- minter authority must be tightly controlled or disabled after setup
- if full supply is minted at genesis, emissions should distribute existing balances instead of creating new supply

Main functions:

- instantiate token metadata
- mint, if enabled
- burn
- transfer
- send
- query token info and balances

### 6.2 `nect-locker`

Purpose:

- lock user `NECT`
- track lock amount and duration
- expose lock power to the app
- support reward multiplier tiers

Main functions:

- create lock
- extend lock
- increase lock
- unlock when mature
- query lock positions
- query effective voting or reward weight

Key outputs:

- locked amount
- lock end timestamp
- multiplier tier
- effective lock power

### 6.3 `nect-rewards-escrow`

Purpose:

- receive epoch reward allocations from the app backend
- split claimable rewards into liquid and locked portions
- route the locked portion into the lock system

Main functions:

- batch deposit epoch rewards
- user claim
- query pending rewards
- query claim history

Critical rule:

- reward settlement must happen per epoch, not per task

### 6.4 `nect-vesting`

Purpose:

- manage team, partner, and advisor vesting
- keep treasury promises enforceable on-chain if desired

Main functions:

- add vesting schedule
- claim vested tokens
- query vesting positions

### 6.5 `nect-treasury-controller`

Purpose:

- receive protocol fees
- split revenue into treasury, buyback reserve, and burn allocation
- optionally restrict actions behind multisig

Main functions:

- accept fee deposits
- record fee categories
- release treasury amounts
- assign buyback budget
- emit accounting events

Important:

- actual buyback execution may remain off-chain in v1
- accounting and authorization should still be strict

### 6.6 `nect-governance-lite`

Recommended after product usage exists.

Purpose:

- signal voting
- campaign prioritization
- treasury recommendations

Do not make this the first contract.

## 7. Application Architecture

### 7.1 Backend Role

The backend remains responsible for:

- task moderation
- anti-fraud
- user scoring
- epoch finalization
- reward calculation
- contract batch submission

This means the app does not need every task event on-chain.

That is good because:

- gas stays low
- moderation stays flexible
- abuse control stays practical

### 7.2 Database Role

Supabase or an equivalent backend should store:

- users
- tasks
- submissions
- approved HP
- epoch snapshots
- reward allocation records
- sponsor payments
- lock mirrors for UI caching

New recommended tables for v1:

- `epochs`
- `epoch_allocations`
- `lock_positions_cache`
- `sponsor_campaigns`
- `protocol_fees`
- `vesting_registry`

### 7.3 Frontend Role

Frontend should:

- connect wallet
- display task progress
- show HP and epoch rewards separately
- show locked `NECT`, liquid `NECT`, and claimable `NECT`
- explain lock incentives clearly

Critical UX rule:

- never show users only one balance
- always separate:
  - liquid balance
  - locked balance
  - claimable balance
  - pending epoch balance

## 8. Reward Flow

Recommended v1 reward pipeline:

1. user completes task
2. backend verifies proof
3. user receives `HP`
4. epoch closes weekly
5. backend calculates each user's `NECT` allocation
6. backend submits batch allocation to `nect-rewards-escrow`
7. user claims
8. claim splits:
   - liquid portion to wallet
   - locked portion to `nect-locker`

This preserves the anti-dump model from the tokenomics plan.

## 9. Fee and Revenue Flow

Recommended revenue pipeline:

1. partner creates sponsored campaign
2. partner pays fee in `NECT`
3. app records campaign and payment category
4. treasury controller receives or records amount
5. fee split:
   - 50% treasury
   - 30% buyback reserve
   - 20% burn allocation

Buyback execution in v1:

- can be run by an approved operations wallet or multisig process
- must be publicly logged

## 10. Wallet and Chain Integration

Current repo wallet code is not enough for production:

- [js/terra-integration.js](C:/ustc-hive-task/js/terra-integration.js)
- [js/wallet-connector.js](C:/ustc-hive-task/js/wallet-connector.js)

Reasons:

- current code is tightly coupled to old assumptions
- wallet-provider patterns across Terra ecosystem have changed over time
- the existing code is also hardcoded to `uusd` flows and old reward assumptions
- CW20 balance and execute flows will need a different adapter path than the current USTC-centric code

Recommended v1 direction:

- rebuild wallet integration as a dedicated adapter layer
- support at least:
  - Terra Station
  - Keplr
  - Galaxy Station if practical

Wallet adapter responsibilities:

- detect wallet
- connect
- query balances
- sign transactions
- broadcast lock and claim messages
- normalize addresses and chain info

## 11. Security Model

### 11.1 Current Repo Risks

The current repo should not be used as-is for token launch.

Key examples:

- frontend-exposed Supabase configuration in [js/config.js#L19](C:/ustc-hive-task/js/config.js#L19)
- insecure user schema patterns in [supabase-setup.sql#L10](C:/ustc-hive-task/supabase-setup.sql#L10)
- over-broad RLS update policy in [supabase-setup.sql#L161](C:/ustc-hive-task/supabase-setup.sql#L161)
- centralized withdrawal bot design in [api/auto-withdraw.js#L10](C:/ustc-hive-task/api/auto-withdraw.js#L10)

### 11.2 v1 Security Requirements

- multisig treasury control
- no plaintext passwords anywhere
- strict RLS policies
- separate admin and user service roles
- deterministic epoch calculation logs
- signed backend operations for reward batches
- event-based reconciliation between database and chain

### 11.3 Contract Security Rules

- no unrestricted mint access
- no hidden admin drains
- pause logic only if narrowly scoped
- all token routing paths must be explicit
- lock and claim calculations must be auditable

## 12. What We Keep from the Current Repo

Keep and refactor:

- public website structure
- dashboard structure
- admin task management flows
- submission workflow
- referral and gamification concepts

Replace or rebuild:

- withdrawal logic
- reward payout logic
- wallet integration layer
- database security model
- contract layer
- hardcoded USTC assumptions

## 13. What We Remove

The following should not be core to the product release:

- direct USTC payout model as the main reward engine
- current `hive-rewards` contract approach
- `core/` as a required runtime dependency for the app

About the current contract:

- it is hardcoded to `uusd`
- it does not implement your final token model
- it currently fails `cargo check`

Relevant file:

- [contracts/hive-rewards/src/lib.rs](C:/ustc-hive-task/contracts/hive-rewards/src/lib.rs)

## 14. Deployment Environments

### 14.1 Local Development

Use for:

- frontend iteration
- backend logic
- contract unit tests

### 14.2 Terra Classic Testnet

Recommended for:

- wallet integration testing
- contract deployment rehearsal
- epoch claim flow validation

The Terra Classic ecosystem hub references `rebel-2` testnet for builders.

### 14.3 Mainnet

Launch only after:

- contract audits or structured review
- dry-run emissions
- treasury multisig setup
- DEX liquidity plan
- emergency operational checklist

## 15. Rollout Phases

### Phase A: Foundation

- finalize token standard
- create token
- build lock contract
- secure backend and database
- remove USTC payout assumptions

### Phase B: Rewards Engine

- build epoch calculator
- build escrow contract
- wire claim flow to wallet UX
- support locked and liquid claim split

### Phase C: Revenue Layer

- launch sponsored campaigns
- add promotion boosts
- add verification badge system
- connect fees to treasury controller

### Phase D: Governance Layer

- launch governance-lite
- add community votes
- add treasury signaling

## 16. Recommended Repo Refactor Map

Suggested future structure:

- `/apps/web`
- `/apps/admin`
- `/services/rewards-engine`
- `/services/epoch-processor`
- `/contracts/nect-token`
- `/contracts/nect-locker`
- `/contracts/nect-rewards-escrow`
- `/contracts/nect-vesting`
- `/contracts/nect-treasury-controller`
- `/docs`

If you keep the current repo flat at first, still separate concerns logically:

- current app UI
- reward processor
- contract packages
- deployment scripts

## 17. v1 Architecture Decision

Primary recommendation:

- launch `NECT` as a CW20 token on Terra Classic
- keep task verification off-chain
- move claim, lock, vesting, and treasury logic on-chain
- use weekly epochs
- never pay fully liquid task rewards by default

## 18. Next Technical Documents

After this architecture document, the next highest-value documents are:

1. `CONTRACT-SPECS-V1.md`
2. `DB-SCHEMA-V2.md`
3. `SECURITY-HARDENING-CHECKLIST.md`
4. `TERRA-CLASSIC-DEPLOYMENT-PLAN.md`
