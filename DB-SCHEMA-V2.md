# Nectar (NECT) Database Schema v2

## 1. Purpose

This document defines the upgraded database design for the `Nectar (NECT)` platform.

The schema must support:

- off-chain task operations
- HP-based user progression
- weekly epoch reward accounting
- CW20 `NECT` claim settlement
- lock state mirroring for UI and analytics
- sponsor campaign billing
- treasury reporting
- safer user and admin controls

This schema replaces the earlier USTC-centric and less secure data model.

## 2. Design Principles

### 2.1 Off-Chain First, On-Chain Verified Settlement

The database is the source of truth for:

- task creation
- moderation
- proof handling
- HP balances
- epoch calculation inputs

The chain is the source of truth for:

- `NECT` token balances
- locks
- claims
- vesting claims
- treasury token movements

### 2.2 Separate Internal Points from Token Balances

Do not mix:

- `HP` as internal progression points
- `NECT` as on-chain CW20 token balances

This is the most important data boundary.

### 2.3 Event-Driven Reconciliation

Any on-chain action that matters to the UI should be mirrored into database cache tables for:

- performance
- reporting
- fraud review
- admin support

But cached chain data must always be treated as mirror data, not canonical data.

## 3. Schema Domains

The v2 schema should be organized into these domains:

1. identity and access
2. tasks and submissions
3. points and progression
4. epochs and reward allocations
5. on-chain state mirrors
6. sponsor campaigns and fee tracking
7. notifications and audit logs

## 4. Core Tables

### 4.1 `profiles`

Purpose:

- application user profile
- account metadata
- public and private user fields

Suggested fields:

| Field | Type | Notes |
|---|---|---|
| `id` | `uuid` | primary key |
| `auth_user_id` | `uuid` | maps to auth provider user id |
| `username` | `text` | unique |
| `display_name` | `text` | nullable |
| `email` | `text` | indexed, not used for plaintext auth |
| `wallet_address` | `text` | Terra Classic address |
| `avatar_url` | `text` | nullable |
| `bio` | `text` | nullable |
| `twitter_handle` | `text` | nullable |
| `telegram_handle` | `text` | nullable |
| `referral_code` | `text` | unique |
| `referred_by_profile_id` | `uuid` | nullable FK to `profiles.id` |
| `role` | `text` | `user`, `admin`, `moderator`, `partner` |
| `status` | `text` | `active`, `suspended`, `deleted` |
| `created_at` | `timestamptz` | |
| `updated_at` | `timestamptz` | |

Important:

- no plaintext password column
- auth belongs in Supabase Auth or another proper auth system

### 4.2 `profile_stats`

Purpose:

- aggregate values for dashboard speed

Suggested fields:

| Field | Type |
|---|---|
| `profile_id` | `uuid` |
| `hp_balance` | `bigint` |
| `hp_total_earned` | `bigint` |
| `hp_total_spent` | `bigint` |
| `completed_task_count` | `integer` |
| `approved_submission_count` | `integer` |
| `pending_submission_count` | `integer` |
| `referral_count` | `integer` |
| `referral_hp_earned` | `bigint` |
| `last_active_at` | `timestamptz` |
| `updated_at` | `timestamptz` |

## 5. Tasks and Moderation

### 5.1 `tasks`

Purpose:

- store reusable task definitions

Suggested fields:

| Field | Type | Notes |
|---|---|---|
| `id` | `uuid` | primary key |
| `title` | `text` | |
| `description` | `text` | |
| `category` | `text` | social, content, referral, partner, etc. |
| `platform` | `text` | x, telegram, discord, website, etc. |
| `reward_hp` | `bigint` | HP reward, not token |
| `proof_type` | `text` | text, link, image, wallet, auto |
| `proof_required` | `boolean` | |
| `task_limit_total` | `integer` | nullable |
| `task_limit_per_user` | `integer` | default 1 |
| `status` | `text` | draft, active, paused, archived |
| `visibility` | `text` | public, premium, elite, partner_only |
| `sponsor_campaign_id` | `uuid` | nullable |
| `created_by_profile_id` | `uuid` | |
| `review_mode` | `text` | auto, manual, hybrid |
| `starts_at` | `timestamptz` | nullable |
| `ends_at` | `timestamptz` | nullable |
| `created_at` | `timestamptz` | |
| `updated_at` | `timestamptz` | |

### 5.2 `task_requirements`

Purpose:

- normalized task rule storage

Examples:

- must follow account
- must join telegram
- must submit tweet link
- must hold lock tier

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `task_id` | `uuid` |
| `requirement_type` | `text` |
| `requirement_value` | `jsonb` |
| `created_at` | `timestamptz` |

### 5.3 `submissions`

Purpose:

- user proof submissions

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `task_id` | `uuid` |
| `profile_id` | `uuid` |
| `proof_text` | `text` |
| `proof_link` | `text` |
| `proof_payload` | `jsonb` |
| `status` | `text` |
| `review_note` | `text` |
| `reviewed_by_profile_id` | `uuid` |
| `reviewed_at` | `timestamptz` |
| `approved_hp` | `bigint` |
| `created_at` | `timestamptz` |
| `updated_at` | `timestamptz` |

Recommended statuses:

- `pending`
- `approved`
- `rejected`
- `flagged`
- `void`

## 6. Points and Internal Economy

### 6.1 `hp_ledger`

Purpose:

- immutable internal points ledger

This should replace ad hoc point mutation logic.

Suggested fields:

| Field | Type | Notes |
|---|---|---|
| `id` | `uuid` | |
| `profile_id` | `uuid` | |
| `entry_type` | `text` | earn, spend, adjustment, referral, penalty, epoch_reserve |
| `amount` | `bigint` | positive or negative |
| `balance_after` | `bigint` | optional but useful |
| `source_type` | `text` | submission, referral, admin, epoch, contest |
| `source_id` | `uuid` | nullable |
| `note` | `text` | nullable |
| `created_by_profile_id` | `uuid` | nullable |
| `created_at` | `timestamptz` | |

### 6.2 `referral_events`

Purpose:

- track referral relationships and rewards

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `referrer_profile_id` | `uuid` |
| `referred_profile_id` | `uuid` |
| `event_type` | `text` |
| `hp_awarded` | `bigint` |
| `source_id` | `uuid` |
| `created_at` | `timestamptz` |

## 7. Epoch and Reward Accounting

### 7.1 `epochs`

Purpose:

- define weekly reward periods

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `epoch_number` | `integer` |
| `starts_at` | `timestamptz` |
| `ends_at` | `timestamptz` |
| `status` | `text` |
| `hp_total` | `bigint` |
| `nect_budget_total` | `numeric(38,0)` |
| `liquid_bps` | `integer` |
| `locked_bps` | `integer` |
| `metadata_hash` | `text` |
| `onchain_epoch_ref` | `text` |
| `finalized_at` | `timestamptz` |
| `created_at` | `timestamptz` |

Recommended statuses:

- `draft`
- `open`
- `calculating`
- `finalized`
- `submitted_onchain`
- `closed`

### 7.2 `epoch_profile_scores`

Purpose:

- frozen per-user HP score per epoch

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `epoch_id` | `uuid` |
| `profile_id` | `uuid` |
| `valid_hp` | `bigint` |
| `boost_multiplier_bps` | `integer` |
| `weighted_hp` | `bigint` |
| `submission_count` | `integer` |
| `referral_hp_component` | `bigint` |
| `status` | `text` |
| `created_at` | `timestamptz` |

### 7.3 `epoch_allocations`

Purpose:

- on-chain reward allocation mirror

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `epoch_id` | `uuid` |
| `profile_id` | `uuid` |
| `wallet_address` | `text` |
| `total_nect_amount` | `numeric(38,0)` |
| `liquid_nect_amount` | `numeric(38,0)` |
| `locked_nect_amount` | `numeric(38,0)` |
| `lock_option_seconds` | `integer` |
| `multiplier_bps` | `integer` |
| `onchain_status` | `text` |
| `claimed_at` | `timestamptz` |
| `claim_tx_hash` | `text` |
| `created_at` | `timestamptz` |
| `updated_at` | `timestamptz` |

Recommended `onchain_status` values:

- `pending_submission`
- `submitted`
- `claimable`
- `claimed`
- `failed`

### 7.4 `epoch_submission_batches`

Purpose:

- track batched writes to `nect-rewards-escrow`

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `epoch_id` | `uuid` |
| `batch_index` | `integer` |
| `allocation_count` | `integer` |
| `submitted_by_profile_id` | `uuid` |
| `tx_hash` | `text` |
| `status` | `text` |
| `error_message` | `text` |
| `submitted_at` | `timestamptz` |

## 8. On-Chain Mirror Tables

These tables improve UX and reporting. They are not canonical chain state.

### 8.1 `wallet_balances_cache`

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `profile_id` | `uuid` |
| `wallet_address` | `text` |
| `nect_liquid_balance` | `numeric(38,0)` |
| `last_synced_height` | `bigint` |
| `last_synced_at` | `timestamptz` |

### 8.2 `lock_positions_cache`

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `onchain_position_id` | `bigint` |
| `profile_id` | `uuid` |
| `wallet_address` | `text` |
| `source_type` | `text` |
| `amount` | `numeric(38,0)` |
| `start_time` | `timestamptz` |
| `end_time` | `timestamptz` |
| `multiplier_bps` | `integer` |
| `status` | `text` |
| `unlock_tx_hash` | `text` |
| `last_synced_at` | `timestamptz` |

### 8.3 `vesting_positions_cache`

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `onchain_schedule_id` | `bigint` |
| `beneficiary_wallet` | `text` |
| `beneficiary_profile_id` | `uuid` |
| `category` | `text` |
| `total_amount` | `numeric(38,0)` |
| `claimed_amount` | `numeric(38,0)` |
| `start_time` | `timestamptz` |
| `cliff_time` | `timestamptz` |
| `end_time` | `timestamptz` |
| `status` | `text` |
| `last_synced_at` | `timestamptz` |

### 8.4 `treasury_events_cache`

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `event_type` | `text` |
| `category` | `text` |
| `amount` | `numeric(38,0)` |
| `tx_hash` | `text` |
| `block_height` | `bigint` |
| `reference_id` | `text` |
| `created_at` | `timestamptz` |

## 9. Sponsor and Revenue Tables

### 9.1 `sponsor_campaigns`

Purpose:

- partner-owned campaigns that create tasks and revenue

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `owner_profile_id` | `uuid` |
| `name` | `text` |
| `slug` | `text` |
| `description` | `text` |
| `status` | `text` |
| `campaign_type` | `text` |
| `budget_hp` | `bigint` |
| `budget_nect` | `numeric(38,0)` |
| `starts_at` | `timestamptz` |
| `ends_at` | `timestamptz` |
| `created_at` | `timestamptz` |
| `updated_at` | `timestamptz` |

### 9.2 `campaign_fee_records`

Purpose:

- fee-level accounting for partner actions

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `campaign_id` | `uuid` |
| `payer_profile_id` | `uuid` |
| `fee_type` | `text` |
| `amount_nect` | `numeric(38,0)` |
| `treasury_nect` | `numeric(38,0)` |
| `buyback_nect` | `numeric(38,0)` |
| `burn_nect` | `numeric(38,0)` |
| `tx_hash` | `text` |
| `status` | `text` |
| `created_at` | `timestamptz` |

Suggested fee types:

- `campaign_create`
- `campaign_promote`
- `verification`
- `contest_entry`
- `analytics_upgrade`

### 9.3 `partner_verifications`

Purpose:

- track verified project and creator states

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `profile_id` | `uuid` |
| `verification_type` | `text` |
| `status` | `text` |
| `required_lock_amount` | `numeric(38,0)` |
| `verified_at` | `timestamptz` |
| `expires_at` | `timestamptz` |
| `created_at` | `timestamptz` |

## 10. Notifications and Audit

### 10.1 `notifications`

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `profile_id` | `uuid` |
| `type` | `text` |
| `title` | `text` |
| `message` | `text` |
| `is_read` | `boolean` |
| `metadata` | `jsonb` |
| `created_at` | `timestamptz` |

### 10.2 `audit_log`

Purpose:

- immutable admin and system action log

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `actor_profile_id` | `uuid` |
| `action_type` | `text` |
| `target_type` | `text` |
| `target_id` | `uuid` |
| `metadata` | `jsonb` |
| `ip_address` | `inet` |
| `created_at` | `timestamptz` |

### 10.3 `system_jobs`

Purpose:

- track epoch processors and sync jobs

Suggested fields:

| Field | Type |
|---|---|
| `id` | `uuid` |
| `job_type` | `text` |
| `status` | `text` |
| `payload` | `jsonb` |
| `result` | `jsonb` |
| `started_at` | `timestamptz` |
| `finished_at` | `timestamptz` |
| `created_at` | `timestamptz` |

## 11. Suggested RLS Policy Direction

Do not use broad policies like:

- everyone can update everyone
- everyone can insert sensitive records

Recommended RLS direction:

### 11.1 `profiles`

- users can read limited public profile fields
- users can update only their own editable fields
- role and status changes admin-only

### 11.2 `submissions`

- users can create their own submissions
- users can read their own submissions
- moderators and admins can read and review all

### 11.3 `hp_ledger`

- users can read their own ledger
- no direct client insert
- inserts only via secure RPC or backend service

### 11.4 `epochs`, `epoch_profile_scores`, `epoch_allocations`

- users can read their own allocation rows
- no client-side insert or update
- only backend service role writes

### 11.5 On-chain cache tables

- users can read only rows tied to their wallet or profile unless the row is public summary data
- sync service writes only

## 12. Recommended Indexes

Add indexes on:

- `profiles.username`
- `profiles.wallet_address`
- `tasks.status`
- `tasks.visibility`
- `tasks.sponsor_campaign_id`
- `submissions.profile_id`
- `submissions.task_id`
- `submissions.status`
- `hp_ledger.profile_id`
- `hp_ledger.created_at`
- `epochs.epoch_number`
- `epochs.status`
- `epoch_profile_scores.epoch_id`
- `epoch_profile_scores.profile_id`
- `epoch_allocations.epoch_id`
- `epoch_allocations.profile_id`
- `epoch_allocations.wallet_address`
- `lock_positions_cache.profile_id`
- `lock_positions_cache.wallet_address`
- `campaign_fee_records.campaign_id`
- `campaign_fee_records.payer_profile_id`
- `audit_log.actor_profile_id`

## 13. Recommended SQL Type Notes

- use `bigint` for HP
- use `numeric(38,0)` for token smallest-unit amounts
- use `jsonb` for flexible metadata
- use `timestamptz` consistently

Avoid:

- storing token amounts in `float`
- storing passwords
- storing mixed semantic balances in one column

## 14. Migration Notes from Current Schema

Current schema issues include:

- plaintext password usage
- direct `points` balance mutation
- USTC-specific withdrawal assumptions
- insufficient separation of off-chain and on-chain state

Migration direction:

### Keep conceptually

- users
- tasks
- submissions
- notifications

### Replace

- `users` -> `profiles`
- `points_history` -> `hp_ledger`
- `withdrawals` -> remove from core reward model
- `staking` -> replace with `lock_positions_cache` and on-chain locks

### Add

- `epochs`
- `epoch_profile_scores`
- `epoch_allocations`
- `campaign_fee_records`
- `wallet_balances_cache`
- `vesting_positions_cache`
- `audit_log`

## 15. Recommended View Layer

Useful SQL views:

### `profile_reward_summary_v`

Combines:

- profile stats
- pending epoch rewards
- claimed rewards
- estimated lock tier

### `campaign_revenue_summary_v`

Combines:

- sponsor fees
- fee routing
- campaign activity

### `epoch_health_summary_v`

Combines:

- epoch HP totals
- allocation totals
- claim progress
- failure counts

## 16. Minimal v2 Implementation Set

If you want the leanest first production-ready schema upgrade, implement these first:

1. `profiles`
2. `profile_stats`
3. `tasks`
4. `submissions`
5. `hp_ledger`
6. `epochs`
7. `epoch_profile_scores`
8. `epoch_allocations`
9. `wallet_balances_cache`
10. `lock_positions_cache`
11. `notifications`
12. `audit_log`

Then add:

1. `sponsor_campaigns`
2. `campaign_fee_records`
3. `partner_verifications`
4. `vesting_positions_cache`
5. `system_jobs`

## 17. Final Recommendation

The database should behave as:

- the operational engine for tasks, moderation, and HP
- the reconciliation layer for chain state
- the reporting layer for sponsors and admins

It should not try to fake on-chain balances as if they were canonical.

That separation is what will keep the platform scalable and trustworthy.
