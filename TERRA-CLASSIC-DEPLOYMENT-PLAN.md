# Nectar (NECT) Terra Classic Deployment Plan

## 1. Purpose

This document defines how `NECT` should move from planning into staged deployment on `Terra Classic`.

The deployment scope includes:

- CW20 token launch
- supporting contract deployment
- testnet rehearsal
- mainnet launch sequence
- operational wallet separation
- launch-week monitoring

## 2. Reference Sources

This deployment plan is based on the Terra Classic ecosystem and documentation hubs you asked us to use:

- [Terra Classic docs hub](https://www.terra-classic.io/docs)
- [Terra Classic ecosystem hub](https://www.terra-classic.io/)
- [classic-terra/core repository](https://github.com/classic-terra/core)

Useful current signals from the Terra Classic ecosystem hub:

- public RPC, LCD, FCD, and gRPC endpoints are listed from providers such as PublicNode, Hexxagon, and BiNodes
- wallet options listed include Terra Station, Keplr, Galaxy Station, and Cosmostation
- testnet access is described as available on `rebel-2`
- DEX options listed include Terraport and Terraswap

This means the plan should assume:

- wallet compatibility matters from day 1
- public infrastructure can be used for testing, but production should not depend on a single public endpoint
- testnet rehearsal is required before mainnet deployment

## 3. Deployment Philosophy

`NECT` should not be deployed as a single “push everything live” event.

Recommended approach:

1. local contract and integration development
2. Terra Classic testnet deployment
3. dry-run operations and reward simulations
4. mainnet contract deployment without public fanfare
5. final verification and treasury funding
6. public activation and UI rollout

This reduces avoidable launch risk.

## 4. Contract Deployment Order

Recommended order:

1. `nect-token`
2. `nect-locker`
3. `nect-rewards-escrow`
4. `nect-vesting`
5. `nect-treasury-controller`

Reason:

- the token must exist first
- lock and claim logic depend on the token address
- vesting and treasury routing should only be wired after core flows are verified

## 5. Wallet and Key Roles

Do not use one wallet for everything.

Recommended wallet separation:

### 5.1 `deployer_wallet`

Purpose:

- stores code
- instantiates contracts
- performs initial ownership handoff

Rules:

- used only for deployment operations
- should not remain long-term contract owner if avoidable

### 5.2 `multisig_admin`

Purpose:

- long-term owner of critical contracts
- treasury-sensitive admin actions
- split updates and emergency controls

Rules:

- should receive ownership after deployment verification

### 5.3 `treasury_wallet`

Purpose:

- holds treasury reserves
- receives treasury portion of protocol revenue

### 5.4 `liquidity_wallet`

Purpose:

- DEX liquidity provisioning
- market bootstrap operations

### 5.5 `ops_wallet`

Purpose:

- non-custodial operational tasks
- buyback execution if used in v1
- gas funding for backend-related submissions where appropriate

### 5.6 `partner_distribution_wallet`

Purpose:

- optional controlled delivery of partner or campaign budgets

## 6. Environment Stages

### 6.1 Stage A: Local Development

Required outcomes:

- contracts compile
- unit tests pass
- config files exist for dev
- contract addresses are not hardcoded
- wallet adapter works in a local mock or test flow

Checklist:

- [ ] `nect-token` compiles
- [ ] `nect-locker` compiles
- [ ] `nect-rewards-escrow` compiles
- [ ] `nect-vesting` compiles
- [ ] `nect-treasury-controller` compiles
- [ ] integration tests for claim -> lock flow pass

### 6.2 Stage B: Terra Classic Testnet

Target network:

- `rebel-2` testnet, as referenced by the Terra Classic ecosystem hub

Goals:

- verify wallet connectivity
- store and instantiate contracts
- verify CW20 interactions
- simulate epoch reward flow
- simulate sponsor fee flow
- verify balance and lock mirrors

Checklist:

- [ ] deploy full contract suite
- [ ] record all code IDs and contract addresses
- [ ] fund test wallets with gas assets
- [ ] verify claim split works exactly
- [ ] verify lock creation from reward claims
- [ ] verify vesting claim behavior
- [ ] verify treasury fee routing
- [ ] verify explorer visibility of txs

### 6.3 Stage C: Mainnet Readiness

Goals:

- verify all final addresses
- confirm multisig ownership
- confirm treasury segmentation
- confirm DEX and market prep
- confirm monitoring

Checklist:

- [ ] final env vars set
- [ ] multisig operational
- [ ] public UI uses mainnet addresses only after final signoff
- [ ] contract ownership transferred where intended
- [ ] emergency runbook reviewed

## 7. Deployment Artifacts to Record

For every deployment, save:

- chain ID
- date and exact UTC timestamp
- git commit hash
- contract source package version
- code ID
- contract address
- instantiation message
- deployer wallet address
- tx hash

Recommended storage:

- internal deployment log
- public launch transparency doc for mainnet addresses

## 8. Mainnet Deployment Sequence

### 8.1 Pre-Deploy

- finalize CW20 metadata
- finalize supply allocations
- finalize multisig addresses
- finalize treasury split parameters
- finalize lock duration options
- finalize reward split basis points

### 8.2 Store Contract Code

Deploy in this order:

1. `nect-token`
2. `nect-locker`
3. `nect-rewards-escrow`
4. `nect-vesting`
5. `nect-treasury-controller`

For each:

- store wasm
- note `code_id`
- verify tx success

### 8.3 Instantiate Contracts

Instantiate in dependency order:

1. `nect-token`
2. `nect-locker`
3. `nect-rewards-escrow`
4. `nect-vesting`
5. `nect-treasury-controller`

Then perform post-instantiation config updates if needed.

### 8.4 Wire Contract Addresses

Post-deployment wiring tasks:

- set token address in locker
- set token and locker addresses in rewards escrow
- set treasury addresses and bps in treasury controller
- set owner and authorized submitter addresses
- set vesting authority if separate

### 8.5 Ownership Transfer

After verification:

- move ownership from deployer wallet to multisig where required
- verify transfer on-chain
- record tx hashes

## 9. Suggested Initial Contract Parameters

### 9.1 `nect-token`

- name: `Nectar`
- symbol: `NECT`
- decimals: `6`
- fixed max supply: `100,000,000 NECT`

Supply plan recommendation:

- mint full supply at initialization or under tightly controlled initial setup
- allocate according to tokenomics plan

### 9.2 `nect-locker`

Recommended lock durations:

- `90 days`
- `180 days`
- `365 days`

Recommended multipliers:

- `12000` bps for 90 days
- `15000` bps for 180 days
- `20000` bps for 365 days

### 9.3 `nect-rewards-escrow`

Recommended default split:

- liquid: `3000` bps
- locked: `7000` bps

Optional first-90-day stricter launch:

- liquid: `2000` bps
- locked: `8000` bps

### 9.4 `nect-treasury-controller`

Recommended fee split:

- treasury: `5000` bps
- buyback reserve: `3000` bps
- burn: `2000` bps

## 10. Initial Token Allocation Execution Plan

Recommended mainnet allocation path:

### 10.1 Treasury

- allocate treasury supply to treasury wallet or treasury contract-controlled address

### 10.2 Vesting

- move team and partner allocations into `nect-vesting`

### 10.3 Ecosystem Reserve

- move ecosystem and rewards reserve into rewards-distribution-controlled address

### 10.4 Liquidity

- move liquidity allocation to dedicated liquidity wallet only when market operations are ready

Important:

- do not preload every operational wallet with unnecessary amounts
- keep idle balances minimized outside secure treasury custody

## 11. Testnet Rehearsal Scenarios

These scenarios must be completed before mainnet.

### Scenario 1: Standard User Lock

- user receives test `NECT`
- user locks tokens
- UI reflects lock power
- unlock only works after maturity

### Scenario 2: Epoch Claim

- backend creates epoch
- backend submits batch allocations
- user claims
- liquid part lands in wallet
- locked part creates a lock position

### Scenario 3: Vesting Claim

- schedule created
- user tries early claim and fails
- user claims after cliff and succeeds

### Scenario 4: Sponsor Fee

- partner pays `NECT`
- treasury controller splits amounts
- events and database mirrors match

### Scenario 5: Ownership Transfer

- deployer transfers control
- multisig executes admin action successfully

## 12. Backend Deployment Dependencies

Before mainnet public launch, backend services must be ready:

- epoch processor
- chain mirror sync worker
- reward batch submitter
- wallet balance sync
- audit logging

Checklist:

- [ ] testnet tx submission verified
- [ ] replay-safe batch logic
- [ ] duplicate submission prevention
- [ ] failed tx retry policy documented
- [ ] alerting enabled

## 13. Frontend Launch Dependencies

Before public release:

- [ ] mainnet contract addresses injected correctly
- [ ] lock tiers visible
- [ ] claim preview visible
- [ ] liquid and locked balances shown separately
- [ ] failed tx states handled cleanly
- [ ] supported wallets tested

Supported wallet direction from Terra Classic ecosystem listings:

- Terra Station
- Keplr
- Galaxy Station
- optionally Cosmostation later

## 14. DEX and Liquidity Readiness

The Terra Classic ecosystem hub currently lists native DEX options such as:

- Terraport
- Terraswap

Before liquidity deployment:

- [ ] confirm NECT CW20 compatibility with target DEX
- [ ] confirm token metadata visibility
- [ ] define paired asset strategy
- [ ] define initial liquidity depth
- [ ] define who controls LP positions

Strategic note:

- avoid launching high emissions before usable liquidity exists
- avoid oversized first-day liquidity if treasury protection is weak

## 15. Launch Day Runbook

### T-24 Hours

- freeze schema changes
- freeze contract changes
- confirm final addresses
- confirm multisig signers available
- confirm explorers and RPC endpoints healthy

### T-6 Hours

- fund deployer wallet with gas
- prepare instantiate payloads
- prepare ownership transfer txs
- prepare transparency notes

### T-0

1. store contracts
2. instantiate contracts
3. verify addresses
4. wire dependencies
5. transfer ownership
6. fund treasury and reserves
7. publish verified addresses internally
8. enable frontend mainnet mode

### T+1 Hour

- verify balance queries
- verify lock flow
- verify claim test using controlled account
- verify treasury events

### T+6 Hours

- review logs and failed txs
- review user wallet connection issues
- review on-chain and DB mirror consistency

## 16. First Week Operational Plan

### Day 1

- contract verification
- wallet support triage
- basic telemetry review

### Day 2-3

- first controlled test claims
- sponsor fee dry-run if not already live
- DEX and liquidity health review

### Day 4-5

- first small public campaign
- monitor sell-through behavior
- compare locked ratio versus expected model

### Day 6-7

- readiness review for wider campaign expansion
- decide whether to keep or tighten liquid claim ratio

## 17. Rollback and Emergency Controls

Have these ready before launch:

- contract pause permissions where applicable
- endpoint failover list
- multisig emergency communication path
- frontend emergency banner
- campaign creation freeze switch
- epoch submission halt procedure

Important:

- rollback for on-chain deployments usually means pause, disable new actions, and migrate forward
- do not assume you can casually undo mainnet state

## 18. Mainnet Go/No-Go Checklist

Do not go live unless all are true:

- [ ] contract suite fully deployed and verified
- [ ] ownership transferred correctly
- [ ] multisig active
- [ ] reward claim flow passes on real network
- [ ] lock flow passes on real network
- [ ] treasury split works
- [ ] backend sync jobs running
- [ ] monitoring and alerts active
- [ ] public contract address list prepared
- [ ] security blockers closed

## 19. Final Recommendation

The cleanest launch sequence is:

1. deploy CW20 `NECT`
2. deploy lock, escrow, vesting, treasury contracts
3. rehearse on `rebel-2`
4. verify end-to-end claim and lock flow
5. mainnet deploy quietly first
6. transfer control to multisig
7. enable public product access only after confirmation

This lowers the chance of a rushed and fragile token launch.
