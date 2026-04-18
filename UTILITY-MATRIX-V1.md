# Nectar (NECT) Utility Matrix v1

## 1. Purpose

This document maps each `NECT` utility to:

- target user group
- expected demand type
- value-capture effect
- sell-pressure impact
- implementation priority

Goal:

`NECT` must be demanded because it unlocks access, reach, reputation, and upside inside the platform.

## 2. Utility Summary

| Utility | User Type | Demand Type | Value-Capture | Sell Pressure Impact | Priority |
|---|---|---|---|---|---|
| Lock for reward multiplier | Users | recurring | increases lock ratio | strongly reduces | P0 |
| Premium quest access | Users | recurring | gated access | reduces | P0 |
| Sponsored task creation | Partners, creators | transactional | protocol revenue | neutral to positive | P0 |
| Campaign promotion boosts | Partners, creators | transactional | protocol revenue | neutral to positive | P0 |
| Contest and event entry | Users | recurring | fee sink | reduces | P1 |
| Referral boost tiers | Users, ambassadors | recurring | lock incentive | reduces | P1 |
| Governance voting power | Holders | sticky | long-term retention | reduces | P1 |
| Partner verification badge | Creators, projects | recurring or locked | treasury revenue | neutral to positive | P1 |
| Launchpad / whitelist access | Users, communities | recurring | demand spike + lock | reduces | P2 |
| Analytics / admin features | Power users, creators | subscription-like | protocol revenue | neutral to positive | P2 |

## 3. P0 Utilities

These are the first utilities that should ship because they directly support the anti-dump design.

### 3.1 Lock for Reward Multiplier

Description:

- Users lock `NECT`
- Locked balance increases their quest reward multiplier
- Larger and longer locks create better platform status

Why it matters:

- directly reduces circulating sell pressure
- aligns active users with platform growth
- gives immediate reason to hold rather than sell

Suggested logic:

| Locked NECT Tier | Reward Multiplier |
|---|---:|
| 2,500 | 1.05x |
| 10,000 | 1.15x |
| 25,000 | 1.30x |
| 50,000 | 1.50x |

Recommended rule:

- multiplier should only apply to approved quests
- prevent whales from dominating by adding weekly reward caps

### 3.2 Premium Quest Access

Description:

- some quests are only visible to users with locked `NECT`
- premium quests should have higher quality, better rewards, or partner allocations

Why it matters:

- turns lock status into access
- creates visible status hierarchy
- gives token holders first-class participation

Suggested access tiers:

| Access Tier | Requirement |
|---|---|
| Basic | no lock required |
| Plus | 5,000 locked `NECT` |
| Pro | 20,000 locked `NECT` |
| Elite | 50,000 locked `NECT` |

### 3.3 Sponsored Task Creation

Description:

- creators, validators, communities, or projects pay `NECT` to launch campaigns

Why it matters:

- creates real transactional demand from non-farmers
- introduces business-side revenue into the token economy
- links growth activity to token demand

Suggested fee model:

- base campaign listing fee in `NECT`
- optional add-ons in `NECT`
- volume discounts only for locked holders

### 3.4 Campaign Promotion Boosts

Description:

- partners spend `NECT` to push tasks higher in discovery

Why it matters:

- creates repeat revenue from serious users
- builds a marketing economy around the platform

Suggested boost options:

| Boost Type | Example Fee |
|---|---:|
| Homepage feature | 2,500 `NECT` |
| Category boost | 1,000 `NECT` |
| 48h spotlight | 1,500 `NECT` |
| Partner badge placement | 750 `NECT` |

## 4. P1 Utilities

### 4.1 Contest and Event Entry

Description:

- users spend or lock `NECT` to enter special competitions

Examples:

- weekly leaderboard cups
- creator challenges
- referral tournaments
- partner campaign raffles

Why it matters:

- creates fun recurring sinks
- increases stickiness and community activity

### 4.2 Referral Boost Tiers

Description:

- users who lock `NECT` get better referral rewards or access to referral campaigns

Suggested example:

| Tier | Locked NECT | Referral Bonus |
|---|---:|---:|
| Base | 0 | 5% |
| Boost I | 5,000 | 7% |
| Boost II | 15,000 | 10% |
| Boost III | 40,000 | 15% |

Important:

- referral boosts should increase earnings quality, not enable abusive loops

### 4.3 Governance Voting Power

Description:

- locked `NECT` receives voting rights

Early voting topics:

- which quest categories get treasury support
- which partners are featured
- which new campaign formats launch next

Why it matters:

- gives holders a strategic role
- supports retention without forcing financial-only narratives

### 4.4 Partner Verification Badge

Description:

- projects or creators lock `NECT` to signal seriousness and receive a visible verified status

Why it matters:

- increases trust
- makes token useful for B2B credibility

Suggested rule:

- verification badge requires lock, not a one-time burn only

## 5. P2 Utilities

### 5.1 Launchpad and Whitelist Access

Description:

- future partner launches can reserve allowlists or guaranteed allocations for locked `NECT` holders

Why it matters:

- high-value utility
- best added after the platform already has users and partner flow

### 5.2 Analytics and Creator Tools

Description:

- creators pay `NECT` for advanced dashboard tools
- examples: campaign stats, conversion funnels, fraud flags, cohort reports

Why it matters:

- recurring protocol revenue
- real software demand

## 6. Fee Routing Model

All platform-side `NECT` fees should not be treated the same.

Recommended standard routing:

- `50%` treasury
- `30%` buyback and lock
- `20%` burn

This applies to:

- sponsored tasks
- premium boosts
- verification fees
- contest entry fees
- creator tool subscriptions

## 7. Utility by User Persona

### 7.1 Quest User

Main reasons to hold:

- unlock better quests
- increase reward multipliers
- enter special contests
- improve referral earnings

### 7.2 Creator

Main reasons to hold or spend:

- create campaigns
- promote campaigns
- get verified
- access analytics

### 7.3 Partner Project

Main reasons to hold or spend:

- run launch campaigns
- buy community activation
- secure premium placement
- access whitelist mechanics

### 7.4 Long-Term Holder

Main reasons to hold:

- governance
- access
- buyback support
- better utility over time

## 8. Utility Scoring

Below is a practical scorecard for what matters most in v1.

| Utility | Demand Strength | Retention Strength | Complexity | Overall v1 Fit |
|---|---:|---:|---:|---:|
| Reward lock multiplier | 10 | 10 | 5 | 10 |
| Premium quest gating | 9 | 9 | 4 | 10 |
| Sponsored tasks | 9 | 7 | 6 | 10 |
| Promotion boosts | 8 | 6 | 4 | 9 |
| Contest entry | 7 | 7 | 4 | 8 |
| Referral boosts | 7 | 8 | 5 | 8 |
| Governance | 6 | 8 | 6 | 7 |
| Verification badge | 6 | 7 | 3 | 8 |
| Launchpad access | 9 | 8 | 8 | 6 |
| Analytics tools | 7 | 6 | 7 | 6 |

## 9. Recommended v1 Launch Bundle

Launch with these utilities first:

1. lock for reward multiplier
2. premium quest access
3. sponsored task creation
4. campaign promotion boosts
5. verification badge

Add next:

1. contests
2. referral boosts
3. governance-lite

Add later:

1. launchpad and whitelist
2. premium analytics

## 10. Guardrails

- no utility should depend only on burning tokens forever
- access should prefer locking over pure spending
- whales must not gain infinite reward advantage
- platform-side revenues should be visible and auditable
- token sinks must be paired with actual product value

## 11. Final Rule

If a feature does not create one of these outcomes, it should not be treated as core `NECT` utility:

- stronger lock demand
- stronger recurring protocol revenue
- stronger creator or partner demand
- stronger retention for active users
