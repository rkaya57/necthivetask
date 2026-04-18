# Nectar (NECT) Tokenomics v1

## 1. Token Identity

- Project token name: `Nectar`
- Ticker: `NECT`
- Network target: `Terra Classic`
- Core role: platform utility, access, governance, and value-capture token
- Primary principle: `NECT` should not behave like a simple reward token that users instantly dump after claiming

## 2. Token Thesis

Nectar is designed to power a task and community growth platform on Terra Classic.

Users should not earn liquid `NECT` directly for every completed task. Instead:

1. Users complete tasks and earn off-chain `Hive Points (HP)`.
2. HP converts into `NECT` claim rights during weekly epochs.
3. Only a small portion of each claim becomes immediately liquid.
4. The larger portion becomes locked or staked to align users with platform growth.

This structure reduces immediate sell pressure and turns participation into long-term alignment.

## 3. Core Utility

`NECT` must always do more than pay rewards.

### 3.1 User Utility

- Access premium quests
- Unlock reward multipliers through staking or locking
- Enter contests, campaigns, and gated events
- Gain access to partner-only or whitelist-only missions
- Boost profile visibility and reputation tiers

### 3.2 Creator and Partner Utility

- Pay to create sponsored tasks
- Pay to promote campaigns
- Lock `NECT` to receive better placement and trust badges
- Use `NECT` for launch campaigns, waitlists, and community growth funnels

### 3.3 Protocol Utility

- Governance voting
- Treasury signaling
- Ecosystem grant participation
- Fee discounts when paid in `NECT`
- Access to premium analytics or automation features later

## 4. Supply Design

- Max supply: `100,000,000 NECT`
- Initial circulating supply target: `11,000,000 NECT`
- Supply model: fixed cap
- Inflation model: none beyond the pre-defined max supply

Reasoning:

- `100M` is large enough for broad community distribution
- It is still small enough to remain understandable in UI, treasury planning, and emissions
- Fixed cap creates a clearer long-term narrative than open inflation

## 5. Allocation

| Category | Share | Amount |
|---|---:|---:|
| Ecosystem emissions and quest rewards | 25% | 25,000,000 |
| Community treasury | 18% | 18,000,000 |
| Liquidity and market bootstrapping | 15% | 15,000,000 |
| Team | 12% | 12,000,000 |
| Strategic partners and integrations | 10% | 10,000,000 |
| Staking and lock incentives | 8% | 8,000,000 |
| Early community airdrop and claim | 6% | 6,000,000 |
| Ambassador and creator program | 4% | 4,000,000 |
| Operations reserve | 2% | 2,000,000 |

## 6. Vesting and Unlocks

### 6.1 Team

- `12-month cliff`
- `24-month linear vesting` after cliff
- No early unlocks

### 6.2 Strategic Partners

- `6-month cliff`
- `18-month linear vesting`
- Milestone-based distribution preferred for non-core partners

### 6.3 Treasury

- Held in multisig
- Governed release windows
- Public reporting for each deployment

### 6.4 Ecosystem Emissions

- Distributed over `48 months`
- Front-loaded only lightly
- Emissions should reduce over time, not increase

### 6.5 Liquidity Allocation

- Not all deployed on day 1
- Phase deployment across launch and post-launch milestones

## 7. Initial Circulating Supply

Target at launch:

- Liquidity bootstrap: `6,000,000`
- Early community claim: `2,000,000`
- Staking incentive float: `1,500,000`
- Partner rollout float: `1,000,000`
- Ecosystem launch incentives: `500,000`

Total initial circulating target:

- `11,000,000 NECT`

This is intentionally conservative. A lower initial float reduces the chance that emissions overwhelm demand in the first months.

## 8. Anti-Dump Reward Model

This is the most important part of the design.

### 8.1 Reward Flow

Users do not receive fully liquid `NECT` for every task.

Instead:

1. Complete task
2. Earn `HP`
3. HP is finalized at epoch end
4. Epoch converts HP into `NECT` claimable allocation
5. Claim splits into liquid and locked portions

### 8.2 Claim Split

Recommended default split:

- `30% liquid`
- `70% locked`

Alternative stricter launch-phase split:

- `20% liquid`
- `80% locked`

### 8.3 Lock Options and Multipliers

Users choose a lock period for the locked portion:

| Lock Period | Multiplier |
|---|---:|
| 3 months | 1.2x |
| 6 months | 1.5x |
| 12 months | 2.0x |

This makes long-term participation more attractive than instant selling.

### 8.4 Unlock Rules

- Locked rewards unlock linearly after the selected lock period begins
- Early unlock should not exist in v1
- If early unlock is ever added later, it should include a severe penalty and partial burn

## 9. Value-Capture Loops

The token needs ongoing sinks and demand.

### 9.1 Sponsored Tasks

Brands, creators, validators, communities, and projects pay to create campaigns.

Fee logic:

- Base listing fee in `NECT`
- Optional promotion fee in `NECT`
- Part of collected fees goes to treasury
- Part is used for buyback-and-lock or buyback-and-burn

### 9.2 Reward Boosts

Users who lock `NECT` receive:

- higher quest earning caps
- better campaign access
- boosted referral percentages
- higher airdrop weight

### 9.3 Premium Access

Locked `NECT` can gate:

- premium missions
- launchpad participation
- whitelist campaigns
- early access drops
- creator dashboards or analytics tiers

### 9.4 Governance

Governance should not begin on day 1 for everything.

Suggested rollout:

- Phase 1: non-binding sentiment voting
- Phase 2: treasury signaling
- Phase 3: selected on-chain governance actions

## 10. Burn and Buyback Policy

Do not rely on transaction tax on every transfer in v1.

Instead use targeted value capture:

- Sponsored task fees
- Premium feature fees
- Contest entry fees
- Creator verification fees
- Campaign promotion fees

Recommended fee routing:

- `50%` treasury
- `30%` buyback and lock
- `20%` burn

This keeps the token economy productive instead of punitive.

## 11. Launch Phases

### Phase 1: Closed Utility Launch

- Launch token
- Enable staking or locking
- Keep reward claims conservative
- Open only limited task-to-token conversion

Goal:

- Establish behavior before broad emissions begin

### Phase 2: Growth Engine

- Launch sponsored tasks
- Add creator and project campaign tools
- Start partner quest pools
- Introduce lock-based reward boosts

Goal:

- Turn platform demand into token demand

### Phase 3: Ecosystem Integration

- Add governance
- Add launchpad or whitelist modules
- Add validator and project partnerships
- Route a larger share of protocol revenue into buybacks

Goal:

- Make `NECT` central to platform coordination

## 12. Success Metrics

The token is healthy only if retention and lock participation rise.

Track:

- percentage of supply locked
- average lock duration
- weekly active claimers
- sponsored campaign revenue
- buyback volume
- treasury runway
- reward sell-through ratio
- monthly retained users after first claim

Key north-star metric:

- `Locked NECT / Circulating NECT`

If this ratio rises over time, the token is becoming sticky instead of purely extractive.

## 13. Terra Classic Technical Direction

Preferred architecture for v1:

- Token layer: `CW20 NECT` on Terra Classic
- Utility layer: CosmWasm contracts for lock, staking, reward escrow, and governance
- App layer: off-chain tasks, scoring, moderation, and epoch accounting

Why this direction:

- CW20 gives tighter first-release control over supply and permissions
- lock, reward, vesting, and treasury mechanics stay inside the same CosmWasm workflow
- off-chain task verification remains simpler and cheaper
- v1 delivery becomes easier to manage while the product model is still evolving

## 14. Recommended v1 Product Rules

- Tasks pay in `HP`, not instantly in liquid `NECT`
- Weekly epoch conversion only
- Claim split must include a locked majority
- Premium features should require `NECT` or locked `NECT`
- Sponsored campaigns must be a revenue source from the beginning
- Team and partner tokens must remain visibly vested
- Treasury movements should be publicly logged

## 15. Positioning Statement

`NECT` is not a farm-and-dump reward token.

It is the coordination asset of a Terra Classic growth platform:

- users earn reputation and claim rights
- creators buy distribution
- partners buy community activation
- holders lock for access, multipliers, and governance
- protocol revenue feeds treasury, buybacks, and controlled burn

## 16. Working Assumptions

This v1 assumes:

- the platform remains task-centric
- Terra Classic is the primary chain
- USTC and LUNC may still be supported as payment or campaign assets
- `NECT` becomes the platform-native coordination token rather than a simple payout asset

## 17. Next Deliverables

After this document, the next recommended planning outputs are:

1. `Utility Matrix v1`
2. `Emission Schedule v1`
3. `Vesting Table and Unlock Calendar`
4. `Launch Checklist for Terra Classic`
5. `Contract Architecture v1`
