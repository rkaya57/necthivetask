# Nectar (NECT) Emission Schedule v1

## 1. Purpose

This document defines how `NECT` enters circulation over time.

Goals:

- avoid heavy early sell pressure
- reward real participation
- create predictability for holders and partners
- align emissions with platform growth phases

## 2. Emission Philosophy

`NECT` should not be emitted like a standard farm token.

Emission rules:

- emissions must be capped by the 100M max supply
- early emissions must be conservative
- rewards should flow through `HP -> epoch conversion -> split claim`
- locked participation should be favored over immediate liquidity

## 3. Pools Covered by This Schedule

This document mainly schedules:

- ecosystem emissions and quest rewards
- staking and lock incentives
- early community claims

Other allocations such as team, treasury, and partners are governed by vesting, not emissions.

## 4. Allocation Reference

| Pool | Amount |
|---|---:|
| Ecosystem emissions and quest rewards | 25,000,000 |
| Staking and lock incentives | 8,000,000 |
| Early community airdrop and claim | 6,000,000 |

Total programmatic user-facing distribution pool:

- `39,000,000 NECT`

## 5. Distribution Layers

### 5.1 Layer A: Early Community Claim

Purpose:

- bootstrap first users
- reward early believers
- seed locked supply

Suggested release:

- `2,000,000` at launch-ready claim window
- `2,000,000` over months 2 to 6
- `2,000,000` reserved for milestone campaigns through month 18

Claim rules:

- default claim split still applies
- no fully liquid airdrop

### 5.2 Layer B: Ecosystem Emissions

Purpose:

- reward quest activity
- support partner campaigns
- keep long-term user acquisition sustainable

Total:

- `25,000,000` over `48 months`

### 5.3 Layer C: Staking and Lock Incentives

Purpose:

- reward users for reducing float
- support healthy retention metrics

Total:

- `8,000,000` over `36 months`

## 6. 48-Month Ecosystem Emission Curve

Recommended shape:

- modest start
- growth support in months 4 to 18
- gradual decline after that

### 6.1 Ecosystem Emission by Phase

| Phase | Months | % of Ecosystem Pool | Amount |
|---|---|---:|---:|
| Bootstrap | 1-6 | 12% | 3,000,000 |
| Growth | 7-18 | 33% | 8,250,000 |
| Expansion | 19-30 | 30% | 7,500,000 |
| Maturity | 31-48 | 25% | 6,250,000 |

This keeps emissions meaningful, but prevents a reckless launch phase.

### 6.2 Monthly Average by Phase

| Phase | Monthly Average |
|---|---:|
| Bootstrap | 500,000 |
| Growth | 687,500 |
| Expansion | 625,000 |
| Maturity | 347,222 |

## 7. Staking and Lock Incentive Curve

Total:

- `8,000,000` over `36 months`

Suggested phase split:

| Phase | Months | % of Lock Pool | Amount |
|---|---|---:|---:|
| Formation | 1-6 | 20% | 1,600,000 |
| Accumulation | 7-18 | 40% | 3,200,000 |
| Retention | 19-36 | 40% | 3,200,000 |

Reasoning:

- users need stronger incentives early to learn the lock model
- after behavior forms, rates can normalize

## 8. Weekly Epoch Logic

Rewards should be finalized weekly.

Epoch flow:

1. tasks completed during week
2. fraud and moderation checks
3. HP finalized
4. weekly NECT emission budget assigned
5. HP share determines each user allocation
6. claim split applies

Benefits:

- easier abuse review
- flexible emissions during growth
- avoids constant claim spam

## 9. Epoch Budget Formula

Suggested v1 model:

- define a weekly ecosystem budget
- distribute by valid HP share

Example:

- weekly valid HP total: `5,000,000`
- user valid HP: `50,000`
- user share: `1%`
- if weekly budget is `120,000 NECT`, user earns `1,200 NECT`

Then split:

- `360 NECT` liquid
- `840 NECT` locked

## 10. Dynamic Emission Guardrails

The schedule should be directional, not blind.

Recommended controls:

- if weekly active users fall below target, keep budgets flat instead of increasing them
- if sell pressure spikes, tighten liquid ratio instead of adding more token
- if sponsor revenue rises, let buybacks support demand before raising emissions

Do not solve weak retention by printing more token.

## 11. Launch-Year Monthly Target Schedule

Below is a practical v1 target for year 1 ecosystem emissions.

| Month | Target Emission |
|---|---:|
| 1 | 350,000 |
| 2 | 400,000 |
| 3 | 450,000 |
| 4 | 500,000 |
| 5 | 600,000 |
| 6 | 700,000 |
| 7 | 700,000 |
| 8 | 700,000 |
| 9 | 700,000 |
| 10 | 725,000 |
| 11 | 725,000 |
| 12 | 750,000 |

Year 1 total:

- `7,300,000 NECT`

This total includes both user growth pressure and controlled rollout, while still remaining below the full multi-year ecosystem distribution curve.

## 12. Claim Split Policy

Default v1:

- `30% liquid`
- `70% locked`

Possible stricter launch setting for first 90 days:

- `20% liquid`
- `80% locked`

Suggested unlock options for the locked component:

| User Choice | Multiplier | Unlock Style |
|---|---:|---|
| 3-month lock | 1.2x | linear after lock starts |
| 6-month lock | 1.5x | linear after lock starts |
| 12-month lock | 2.0x | linear after lock starts |

## 13. Emission Split by Activity Type

Within the weekly ecosystem pool, do not treat all activity equally.

Suggested split:

| Activity Type | Share |
|---|---:|
| Standard quests | 45% |
| Premium quests | 20% |
| Partner campaigns | 20% |
| Referral and community growth | 10% |
| Seasonal events | 5% |

This allows growth campaigns without distorting the entire token economy.

## 14. Abuse Resistance

Emissions are only sustainable if the platform filters low-quality farming.

Required controls:

- proof review or partner verification
- duplicate-account detection
- delayed epoch finalization
- per-user weekly caps
- boosted rewards tied to lock, not just raw volume

Recommended v1 limits:

- max rewarded tasks per user per week
- max referral reward count per week
- premium campaign allowlists for trusted partners

## 15. Emission KPIs

Monitor these monthly:

- circulating growth rate
- net locked ratio
- claim-to-sell ratio
- average claim size
- sponsor-funded reward share
- treasury-funded reward share
- buyback coverage ratio

Healthy direction:

- a larger share of rewards becomes partner-funded over time
- treasury dependence falls over time

## 16. Sunset and Rebalancing Rules

At the end of each major phase:

- review retention
- review sponsor demand
- review lock ratio
- review market depth

Allow parameter tuning for:

- liquid claim ratio
- weekly budget caps
- premium quest allocation
- lock incentive rates

Do not change:

- max supply
- core vesting promises

## 17. Recommended Year-by-Year View

### Year 1

- teach users to lock
- build partner campaigns
- keep liquid flow conservative

### Year 2

- scale premium quests
- shift more demand toward paid campaign activity
- reduce treasury dependence

### Year 3

- strengthen governance
- use revenue and buybacks to support utility-driven retention

### Year 4

- lower emissions
- rely more on platform revenue and ecosystem demand than on token issuance

## 18. Final Emission Principle

Emission is not the growth engine.

Emission is only the ignition system.

The real growth engine should become:

- sponsored campaign demand
- premium access demand
- locked holder utility
- treasury and revenue-backed buyback support
