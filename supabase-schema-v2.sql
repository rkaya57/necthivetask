-- ================================================
-- NECT Platform - Supabase Schema v2
-- ================================================
-- Terra Classic + CW20 NECT task platform
-- Internal rewards are tracked in HP.
-- On-chain token balances remain canonical on Terra Classic.
-- ================================================

create extension if not exists pgcrypto;

-- ================================================
-- Helpers
-- ================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

create or replace function public.is_service_role()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select auth.role() = 'service_role';
$$;

-- Functions that depend on public.profiles / public.profile_stats are created
-- after the identity tables below to avoid relation-not-found errors.

-- ================================================
-- Identity
-- ================================================

create table if not exists public.profiles (
    id uuid primary key default gen_random_uuid(),
    auth_user_id uuid unique references auth.users(id) on delete cascade,
    username text not null unique,
    display_name text,
    email text,
    wallet_address text,
    avatar_url text,
    bio text,
    twitter_handle text,
    telegram_handle text,
    referral_code text unique,
    referred_by_profile_id uuid references public.profiles(id) on delete set null,
    role text not null default 'user' check (role in ('user', 'admin', 'moderator', 'partner')),
    status text not null default 'active' check (status in ('active', 'suspended', 'deleted')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.profile_stats (
    profile_id uuid primary key references public.profiles(id) on delete cascade,
    hp_balance bigint not null default 0,
    hp_total_earned bigint not null default 0,
    hp_total_spent bigint not null default 0,
    completed_task_count integer not null default 0,
    approved_submission_count integer not null default 0,
    pending_submission_count integer not null default 0,
    referral_count integer not null default 0,
    referral_hp_earned bigint not null default 0,
    last_active_at timestamptz,
    updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_profile_stats_updated_at on public.profile_stats;
create trigger trg_profile_stats_updated_at
before update on public.profile_stats
for each row execute function public.set_updated_at();

create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
    select p.id
    from public.profiles p
    where p.auth_user_id = auth.uid()
    limit 1;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (
        select 1
        from public.profiles p
        where p.auth_user_id = auth.uid()
          and p.role = 'admin'
          and p.status = 'active'
    );
$$;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (
        select 1
        from public.profiles p
        where p.auth_user_id = auth.uid()
          and p.role in ('admin', 'moderator')
          and p.status = 'active'
    );
$$;

create or replace function public.is_partner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (
        select 1
        from public.profiles p
        where p.auth_user_id = auth.uid()
          and p.role in ('admin', 'partner')
          and p.status = 'active'
    );
$$;

create or replace function public.handle_profile_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profile_stats (profile_id)
    values (new.id)
    on conflict (profile_id) do nothing;

    return new;
end;
$$;

drop trigger if exists trg_profiles_insert_profile_stats on public.profiles;
create trigger trg_profiles_insert_profile_stats
after insert on public.profiles
for each row execute function public.handle_profile_created();

create or replace view public.public_profiles_v as
select
    p.id,
    p.username,
    p.display_name,
    p.wallet_address,
    p.avatar_url,
    p.bio,
    p.twitter_handle,
    p.telegram_handle,
    p.referral_code,
    p.role,
    p.created_at
from public.profiles p
where p.status = 'active';

grant select on public.public_profiles_v to anon, authenticated;

-- ================================================
-- Tasks and Moderation
-- ================================================

create table if not exists public.tasks (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    description text,
    category text not null default 'social',
    platform text,
    reward_hp bigint not null default 0,
    proof_type text not null default 'text',
    proof_required boolean not null default true,
    task_limit_total integer,
    task_limit_per_user integer not null default 1,
    status text not null default 'draft' check (status in ('draft', 'active', 'paused', 'archived')),
    visibility text not null default 'public' check (visibility in ('public', 'premium', 'elite', 'partner_only')),
    sponsor_campaign_id uuid,
    created_by_profile_id uuid references public.profiles(id) on delete set null,
    review_mode text not null default 'manual' check (review_mode in ('auto', 'manual', 'hybrid')),
    starts_at timestamptz,
    ends_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.task_requirements (
    id uuid primary key default gen_random_uuid(),
    task_id uuid not null references public.tasks(id) on delete cascade,
    requirement_type text not null,
    requirement_value jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);

create table if not exists public.submissions (
    id uuid primary key default gen_random_uuid(),
    task_id uuid not null references public.tasks(id) on delete cascade,
    profile_id uuid not null references public.profiles(id) on delete cascade,
    proof_text text,
    proof_link text,
    proof_payload jsonb not null default '{}'::jsonb,
    status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'flagged', 'void')),
    review_note text,
    reviewed_by_profile_id uuid references public.profiles(id) on delete set null,
    reviewed_at timestamptz,
    approved_hp bigint not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

drop trigger if exists trg_submissions_updated_at on public.submissions;
create trigger trg_submissions_updated_at
before update on public.submissions
for each row execute function public.set_updated_at();

-- ================================================
-- HP and Referrals
-- ================================================

create table if not exists public.hp_ledger (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null references public.profiles(id) on delete cascade,
    entry_type text not null check (entry_type in ('earn', 'spend', 'adjustment', 'referral', 'penalty', 'epoch_reserve')),
    amount bigint not null,
    balance_after bigint,
    source_type text not null,
    source_id uuid,
    note text,
    created_by_profile_id uuid references public.profiles(id) on delete set null,
    created_at timestamptz not null default now()
);

create table if not exists public.referral_events (
    id uuid primary key default gen_random_uuid(),
    referrer_profile_id uuid not null references public.profiles(id) on delete cascade,
    referred_profile_id uuid not null references public.profiles(id) on delete cascade,
    event_type text not null,
    hp_awarded bigint not null default 0,
    source_id uuid,
    created_at timestamptz not null default now()
);

-- ================================================
-- Epochs and Reward Accounting
-- ================================================

create table if not exists public.epochs (
    id uuid primary key default gen_random_uuid(),
    epoch_number integer not null unique,
    starts_at timestamptz not null,
    ends_at timestamptz not null,
    status text not null default 'draft' check (status in ('draft', 'open', 'calculating', 'finalized', 'submitted_onchain', 'closed')),
    hp_total bigint not null default 0,
    nect_budget_total numeric(38,0) not null default 0,
    liquid_bps integer not null default 3000,
    locked_bps integer not null default 7000,
    metadata_hash text,
    onchain_epoch_ref text,
    finalized_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint epoch_split_bps_chk check (liquid_bps + locked_bps = 10000)
);

create table if not exists public.epoch_profile_scores (
    id uuid primary key default gen_random_uuid(),
    epoch_id uuid not null references public.epochs(id) on delete cascade,
    profile_id uuid not null references public.profiles(id) on delete cascade,
    valid_hp bigint not null default 0,
    boost_multiplier_bps integer not null default 10000,
    weighted_hp bigint not null default 0,
    submission_count integer not null default 0,
    referral_hp_component bigint not null default 0,
    status text not null default 'pending' check (status in ('pending', 'finalized', 'void')),
    created_at timestamptz not null default now(),
    unique (epoch_id, profile_id)
);

create table if not exists public.epoch_allocations (
    id uuid primary key default gen_random_uuid(),
    epoch_id uuid not null references public.epochs(id) on delete cascade,
    profile_id uuid not null references public.profiles(id) on delete cascade,
    wallet_address text not null,
    total_nect_amount numeric(38,0) not null default 0,
    liquid_nect_amount numeric(38,0) not null default 0,
    locked_nect_amount numeric(38,0) not null default 0,
    lock_option_seconds integer not null,
    multiplier_bps integer not null default 10000,
    onchain_status text not null default 'pending_submission' check (onchain_status in ('pending_submission', 'submitted', 'claimable', 'claimed', 'failed')),
    claimed_at timestamptz,
    claim_tx_hash text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (epoch_id, profile_id)
);

create table if not exists public.epoch_submission_batches (
    id uuid primary key default gen_random_uuid(),
    epoch_id uuid not null references public.epochs(id) on delete cascade,
    batch_index integer not null,
    allocation_count integer not null default 0,
    submitted_by_profile_id uuid references public.profiles(id) on delete set null,
    tx_hash text,
    status text not null default 'pending' check (status in ('pending', 'submitted', 'confirmed', 'failed')),
    error_message text,
    submitted_at timestamptz,
    created_at timestamptz not null default now(),
    unique (epoch_id, batch_index)
);

drop trigger if exists trg_epochs_updated_at on public.epochs;
create trigger trg_epochs_updated_at
before update on public.epochs
for each row execute function public.set_updated_at();

drop trigger if exists trg_epoch_allocations_updated_at on public.epoch_allocations;
create trigger trg_epoch_allocations_updated_at
before update on public.epoch_allocations
for each row execute function public.set_updated_at();

-- ================================================
-- Chain Mirror Tables
-- ================================================

create table if not exists public.wallet_balances_cache (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null references public.profiles(id) on delete cascade,
    wallet_address text not null,
    nect_liquid_balance numeric(38,0) not null default 0,
    last_synced_height bigint,
    last_synced_at timestamptz,
    unique (profile_id, wallet_address)
);

create table if not exists public.lock_positions_cache (
    id uuid primary key default gen_random_uuid(),
    onchain_position_id bigint not null unique,
    profile_id uuid references public.profiles(id) on delete set null,
    wallet_address text not null,
    source_type text not null,
    amount numeric(38,0) not null default 0,
    start_time timestamptz not null,
    end_time timestamptz not null,
    multiplier_bps integer not null default 10000,
    status text not null default 'locked' check (status in ('locked', 'unlocked')),
    unlock_tx_hash text,
    last_synced_at timestamptz
);

create table if not exists public.vesting_positions_cache (
    id uuid primary key default gen_random_uuid(),
    onchain_schedule_id bigint not null unique,
    beneficiary_wallet text not null,
    beneficiary_profile_id uuid references public.profiles(id) on delete set null,
    category text not null,
    total_amount numeric(38,0) not null default 0,
    claimed_amount numeric(38,0) not null default 0,
    start_time timestamptz not null,
    cliff_time timestamptz not null,
    end_time timestamptz not null,
    status text not null default 'active' check (status in ('active', 'revoked', 'completed')),
    last_synced_at timestamptz
);

create table if not exists public.treasury_events_cache (
    id uuid primary key default gen_random_uuid(),
    event_type text not null,
    category text,
    amount numeric(38,0) not null default 0,
    tx_hash text,
    block_height bigint,
    reference_id text,
    created_at timestamptz not null default now()
);

-- ================================================
-- Campaigns and Revenue
-- ================================================

create table if not exists public.sponsor_campaigns (
    id uuid primary key default gen_random_uuid(),
    owner_profile_id uuid not null references public.profiles(id) on delete cascade,
    name text not null,
    slug text not null unique,
    description text,
    status text not null default 'draft' check (status in ('draft', 'active', 'paused', 'archived')),
    campaign_type text not null,
    budget_hp bigint not null default 0,
    budget_nect numeric(38,0) not null default 0,
    starts_at timestamptz,
    ends_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.campaign_fee_records (
    id uuid primary key default gen_random_uuid(),
    campaign_id uuid references public.sponsor_campaigns(id) on delete set null,
    payer_profile_id uuid references public.profiles(id) on delete set null,
    fee_type text not null check (fee_type in ('campaign_create', 'campaign_promote', 'verification', 'contest_entry', 'analytics_upgrade')),
    amount_nect numeric(38,0) not null default 0,
    treasury_nect numeric(38,0) not null default 0,
    buyback_nect numeric(38,0) not null default 0,
    burn_nect numeric(38,0) not null default 0,
    tx_hash text,
    status text not null default 'pending' check (status in ('pending', 'confirmed', 'failed')),
    created_at timestamptz not null default now()
);

create table if not exists public.partner_verifications (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null references public.profiles(id) on delete cascade,
    verification_type text not null,
    status text not null default 'pending' check (status in ('pending', 'active', 'expired', 'revoked')),
    required_lock_amount numeric(38,0) not null default 0,
    verified_at timestamptz,
    expires_at timestamptz,
    created_at timestamptz not null default now(),
    unique (profile_id, verification_type)
);

drop trigger if exists trg_sponsor_campaigns_updated_at on public.sponsor_campaigns;
create trigger trg_sponsor_campaigns_updated_at
before update on public.sponsor_campaigns
for each row execute function public.set_updated_at();

-- ================================================
-- Notifications, Audit, Jobs
-- ================================================

create table if not exists public.notifications (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null references public.profiles(id) on delete cascade,
    type text not null,
    title text not null,
    message text,
    is_read boolean not null default false,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
    id uuid primary key default gen_random_uuid(),
    actor_profile_id uuid references public.profiles(id) on delete set null,
    action_type text not null,
    target_type text not null,
    target_id uuid,
    metadata jsonb not null default '{}'::jsonb,
    ip_address inet,
    created_at timestamptz not null default now()
);

create table if not exists public.system_jobs (
    id uuid primary key default gen_random_uuid(),
    job_type text not null,
    status text not null default 'pending' check (status in ('pending', 'running', 'succeeded', 'failed')),
    payload jsonb not null default '{}'::jsonb,
    result jsonb not null default '{}'::jsonb,
    started_at timestamptz,
    finished_at timestamptz,
    created_at timestamptz not null default now()
);

-- ================================================
-- Indexes
-- ================================================

create index if not exists idx_profiles_auth_user_id on public.profiles(auth_user_id);
create index if not exists idx_profiles_username on public.profiles(username);
create index if not exists idx_profiles_wallet_address on public.profiles(wallet_address);
create index if not exists idx_profiles_role on public.profiles(role);

create index if not exists idx_tasks_status on public.tasks(status);
create index if not exists idx_tasks_visibility on public.tasks(visibility);
create index if not exists idx_tasks_sponsor_campaign_id on public.tasks(sponsor_campaign_id);
create index if not exists idx_tasks_created_by_profile_id on public.tasks(created_by_profile_id);

create index if not exists idx_submissions_profile_id on public.submissions(profile_id);
create index if not exists idx_submissions_task_id on public.submissions(task_id);
create index if not exists idx_submissions_status on public.submissions(status);

create index if not exists idx_hp_ledger_profile_id on public.hp_ledger(profile_id);
create index if not exists idx_hp_ledger_created_at on public.hp_ledger(created_at);

create index if not exists idx_referral_events_referrer_profile_id on public.referral_events(referrer_profile_id);
create index if not exists idx_referral_events_referred_profile_id on public.referral_events(referred_profile_id);

create index if not exists idx_epochs_status on public.epochs(status);
create index if not exists idx_epoch_profile_scores_epoch_id on public.epoch_profile_scores(epoch_id);
create index if not exists idx_epoch_profile_scores_profile_id on public.epoch_profile_scores(profile_id);
create index if not exists idx_epoch_allocations_epoch_id on public.epoch_allocations(epoch_id);
create index if not exists idx_epoch_allocations_profile_id on public.epoch_allocations(profile_id);
create index if not exists idx_epoch_allocations_wallet_address on public.epoch_allocations(wallet_address);

create index if not exists idx_wallet_balances_cache_profile_id on public.wallet_balances_cache(profile_id);
create index if not exists idx_lock_positions_cache_profile_id on public.lock_positions_cache(profile_id);
create index if not exists idx_lock_positions_cache_wallet_address on public.lock_positions_cache(wallet_address);
create index if not exists idx_vesting_positions_cache_beneficiary_profile_id on public.vesting_positions_cache(beneficiary_profile_id);

create index if not exists idx_sponsor_campaigns_owner_profile_id on public.sponsor_campaigns(owner_profile_id);
create index if not exists idx_sponsor_campaigns_status on public.sponsor_campaigns(status);
create index if not exists idx_campaign_fee_records_campaign_id on public.campaign_fee_records(campaign_id);
create index if not exists idx_campaign_fee_records_payer_profile_id on public.campaign_fee_records(payer_profile_id);
create index if not exists idx_campaign_fee_records_status on public.campaign_fee_records(status);

create index if not exists idx_notifications_profile_id on public.notifications(profile_id);
create index if not exists idx_notifications_is_read on public.notifications(is_read);
create index if not exists idx_audit_log_actor_profile_id on public.audit_log(actor_profile_id);
create index if not exists idx_system_jobs_status on public.system_jobs(status);

-- ================================================
-- RLS
-- ================================================

alter table public.profiles enable row level security;
alter table public.profile_stats enable row level security;
alter table public.tasks enable row level security;
alter table public.task_requirements enable row level security;
alter table public.submissions enable row level security;
alter table public.hp_ledger enable row level security;
alter table public.referral_events enable row level security;
alter table public.epochs enable row level security;
alter table public.epoch_profile_scores enable row level security;
alter table public.epoch_allocations enable row level security;
alter table public.epoch_submission_batches enable row level security;
alter table public.wallet_balances_cache enable row level security;
alter table public.lock_positions_cache enable row level security;
alter table public.vesting_positions_cache enable row level security;
alter table public.treasury_events_cache enable row level security;
alter table public.sponsor_campaigns enable row level security;
alter table public.campaign_fee_records enable row level security;
alter table public.partner_verifications enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;
alter table public.system_jobs enable row level security;

-- ================================================
-- Policies: Profiles
-- ================================================

drop policy if exists profiles_select_own_or_staff on public.profiles;
create policy profiles_select_own_or_staff
on public.profiles
for select
using (
    auth_user_id = auth.uid()
    or public.is_moderator()
    or public.is_service_role()
);

drop policy if exists profiles_insert_self_or_service on public.profiles;
create policy profiles_insert_self_or_service
on public.profiles
for insert
with check (
    public.is_service_role()
    or (
        auth.role() = 'authenticated'
        and auth_user_id = auth.uid()
        and role = 'user'
        and status = 'active'
    )
);

drop policy if exists profiles_update_self_or_service on public.profiles;
create policy profiles_update_self_or_service
on public.profiles
for update
using (
    auth_user_id = auth.uid()
    or public.is_service_role()
    or public.is_admin()
)
with check (
    public.is_service_role()
    or public.is_admin()
    or (
        auth_user_id = auth.uid()
        and role = 'user'
        and status = 'active'
    )
);

-- ================================================
-- Policies: Profile Stats
-- ================================================

drop policy if exists profile_stats_select_own_or_staff on public.profile_stats;
create policy profile_stats_select_own_or_staff
on public.profile_stats
for select
using (
    profile_id = public.current_profile_id()
    or public.is_moderator()
    or public.is_service_role()
);

drop policy if exists profile_stats_write_service_only on public.profile_stats;
create policy profile_stats_write_service_only
on public.profile_stats
for all
using (public.is_service_role())
with check (public.is_service_role());

-- ================================================
-- Policies: Tasks and Requirements
-- ================================================

drop policy if exists tasks_select_visible on public.tasks;
create policy tasks_select_visible
on public.tasks
for select
using (
    status = 'active'
    or created_by_profile_id = public.current_profile_id()
    or public.is_moderator()
    or public.is_service_role()
);

drop policy if exists tasks_insert_staff_only on public.tasks;
create policy tasks_insert_staff_only
on public.tasks
for insert
with check (
    public.is_moderator()
    or public.is_service_role()
);

drop policy if exists tasks_update_staff_or_creator on public.tasks;
create policy tasks_update_staff_or_creator
on public.tasks
for update
using (
    public.is_moderator()
    or public.is_service_role()
    or created_by_profile_id = public.current_profile_id()
)
with check (
    public.is_moderator()
    or public.is_service_role()
    or created_by_profile_id = public.current_profile_id()
);

drop policy if exists task_requirements_select_visible on public.task_requirements;
create policy task_requirements_select_visible
on public.task_requirements
for select
using (
    exists (
        select 1
        from public.tasks t
        where t.id = task_id
          and (
              t.status = 'active'
              or t.created_by_profile_id = public.current_profile_id()
              or public.is_moderator()
              or public.is_service_role()
          )
    )
);

drop policy if exists task_requirements_write_staff_only on public.task_requirements;
create policy task_requirements_write_staff_only
on public.task_requirements
for all
using (public.is_moderator() or public.is_service_role())
with check (public.is_moderator() or public.is_service_role());

-- ================================================
-- Policies: Submissions
-- ================================================

drop policy if exists submissions_select_own_or_staff on public.submissions;
create policy submissions_select_own_or_staff
on public.submissions
for select
using (
    profile_id = public.current_profile_id()
    or public.is_moderator()
    or public.is_service_role()
);

drop policy if exists submissions_insert_own on public.submissions;
create policy submissions_insert_own
on public.submissions
for insert
with check (
    profile_id = public.current_profile_id()
    and exists (
        select 1
        from public.tasks t
        where t.id = task_id
          and t.status = 'active'
    )
);

drop policy if exists submissions_update_staff_only on public.submissions;
create policy submissions_update_staff_only
on public.submissions
for update
using (
    public.is_moderator()
    or public.is_service_role()
)
with check (
    public.is_moderator()
    or public.is_service_role()
);

-- ================================================
-- Policies: HP and Referrals
-- ================================================

drop policy if exists hp_ledger_select_own_or_staff on public.hp_ledger;
create policy hp_ledger_select_own_or_staff
on public.hp_ledger
for select
using (
    profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
);

drop policy if exists hp_ledger_insert_staff_only on public.hp_ledger;
create policy hp_ledger_insert_staff_only
on public.hp_ledger
for insert
with check (
    public.is_admin()
    or public.is_service_role()
);

drop policy if exists referral_events_select_own_or_staff on public.referral_events;
create policy referral_events_select_own_or_staff
on public.referral_events
for select
using (
    referrer_profile_id = public.current_profile_id()
    or referred_profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
);

drop policy if exists referral_events_insert_staff_only on public.referral_events;
create policy referral_events_insert_staff_only
on public.referral_events
for insert
with check (
    public.is_admin()
    or public.is_service_role()
);

-- ================================================
-- Policies: Epochs and Allocations
-- ================================================

drop policy if exists epochs_select_authenticated on public.epochs;
create policy epochs_select_authenticated
on public.epochs
for select
using (
    auth.role() = 'authenticated'
    or public.is_service_role()
);

drop policy if exists epochs_write_service_only on public.epochs;
create policy epochs_write_service_only
on public.epochs
for all
using (public.is_service_role() or public.is_admin())
with check (public.is_service_role() or public.is_admin());

drop policy if exists epoch_profile_scores_select_own_or_staff on public.epoch_profile_scores;
create policy epoch_profile_scores_select_own_or_staff
on public.epoch_profile_scores
for select
using (
    profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
);

drop policy if exists epoch_profile_scores_write_service_only on public.epoch_profile_scores;
create policy epoch_profile_scores_write_service_only
on public.epoch_profile_scores
for all
using (public.is_service_role() or public.is_admin())
with check (public.is_service_role() or public.is_admin());

drop policy if exists epoch_allocations_select_own_or_staff on public.epoch_allocations;
create policy epoch_allocations_select_own_or_staff
on public.epoch_allocations
for select
using (
    profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
);

drop policy if exists epoch_allocations_write_service_only on public.epoch_allocations;
create policy epoch_allocations_write_service_only
on public.epoch_allocations
for all
using (public.is_service_role() or public.is_admin())
with check (public.is_service_role() or public.is_admin());

drop policy if exists epoch_submission_batches_staff_only on public.epoch_submission_batches;
create policy epoch_submission_batches_staff_only
on public.epoch_submission_batches
for all
using (public.is_service_role() or public.is_admin())
with check (public.is_service_role() or public.is_admin());

-- ================================================
-- Policies: Chain Mirrors
-- ================================================

drop policy if exists wallet_balances_cache_select_own_or_staff on public.wallet_balances_cache;
create policy wallet_balances_cache_select_own_or_staff
on public.wallet_balances_cache
for select
using (
    profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
);

drop policy if exists wallet_balances_cache_write_service_only on public.wallet_balances_cache;
create policy wallet_balances_cache_write_service_only
on public.wallet_balances_cache
for all
using (public.is_service_role() or public.is_admin())
with check (public.is_service_role() or public.is_admin());

drop policy if exists lock_positions_cache_select_own_or_staff on public.lock_positions_cache;
create policy lock_positions_cache_select_own_or_staff
on public.lock_positions_cache
for select
using (
    profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
);

drop policy if exists lock_positions_cache_write_service_only on public.lock_positions_cache;
create policy lock_positions_cache_write_service_only
on public.lock_positions_cache
for all
using (public.is_service_role() or public.is_admin())
with check (public.is_service_role() or public.is_admin());

drop policy if exists vesting_positions_cache_select_own_or_staff on public.vesting_positions_cache;
create policy vesting_positions_cache_select_own_or_staff
on public.vesting_positions_cache
for select
using (
    beneficiary_profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
);

drop policy if exists vesting_positions_cache_write_service_only on public.vesting_positions_cache;
create policy vesting_positions_cache_write_service_only
on public.vesting_positions_cache
for all
using (public.is_service_role() or public.is_admin())
with check (public.is_service_role() or public.is_admin());

drop policy if exists treasury_events_cache_select_all on public.treasury_events_cache;
create policy treasury_events_cache_select_all
on public.treasury_events_cache
for select
using (true);

drop policy if exists treasury_events_cache_write_staff_only on public.treasury_events_cache;
create policy treasury_events_cache_write_staff_only
on public.treasury_events_cache
for all
using (public.is_service_role() or public.is_admin())
with check (public.is_service_role() or public.is_admin());

-- ================================================
-- Policies: Campaigns and Revenue
-- ================================================

drop policy if exists sponsor_campaigns_select_visible on public.sponsor_campaigns;
create policy sponsor_campaigns_select_visible
on public.sponsor_campaigns
for select
using (
    status = 'active'
    or owner_profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
);

drop policy if exists sponsor_campaigns_insert_partner_or_staff on public.sponsor_campaigns;
create policy sponsor_campaigns_insert_partner_or_staff
on public.sponsor_campaigns
for insert
with check (
    (
        owner_profile_id = public.current_profile_id()
        and public.is_partner()
    )
    or public.is_service_role()
    or public.is_admin()
);

drop policy if exists sponsor_campaigns_update_owner_or_staff on public.sponsor_campaigns;
create policy sponsor_campaigns_update_owner_or_staff
on public.sponsor_campaigns
for update
using (
    owner_profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
)
with check (
    owner_profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
);

drop policy if exists campaign_fee_records_select_own_or_staff on public.campaign_fee_records;
create policy campaign_fee_records_select_own_or_staff
on public.campaign_fee_records
for select
using (
    payer_profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
);

drop policy if exists campaign_fee_records_insert_staff_only on public.campaign_fee_records;
create policy campaign_fee_records_insert_staff_only
on public.campaign_fee_records
for insert
with check (
    public.is_admin()
    or public.is_service_role()
);

drop policy if exists partner_verifications_select_all on public.partner_verifications;
create policy partner_verifications_select_all
on public.partner_verifications
for select
using (true);

drop policy if exists partner_verifications_write_staff_only on public.partner_verifications;
create policy partner_verifications_write_staff_only
on public.partner_verifications
for all
using (public.is_admin() or public.is_service_role())
with check (public.is_admin() or public.is_service_role());

-- ================================================
-- Policies: Notifications, Audit, Jobs
-- ================================================

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own
on public.notifications
for select
using (
    profile_id = public.current_profile_id()
    or public.is_service_role()
    or public.is_admin()
);

drop policy if exists notifications_insert_staff_only on public.notifications;
create policy notifications_insert_staff_only
on public.notifications
for insert
with check (
    public.is_admin()
    or public.is_service_role()
);

drop policy if exists notifications_update_own_or_staff on public.notifications;
create policy notifications_update_own_or_staff
on public.notifications
for update
using (
    profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
)
with check (
    profile_id = public.current_profile_id()
    or public.is_admin()
    or public.is_service_role()
);

drop policy if exists audit_log_staff_only on public.audit_log;
create policy audit_log_staff_only
on public.audit_log
for all
using (public.is_admin() or public.is_service_role())
with check (public.is_admin() or public.is_service_role());

drop policy if exists system_jobs_staff_only on public.system_jobs;
create policy system_jobs_staff_only
on public.system_jobs
for all
using (public.is_admin() or public.is_service_role())
with check (public.is_admin() or public.is_service_role());

-- ================================================
-- Completed
-- ================================================
-- Next step:
-- 1. Review policies against your exact frontend flow
-- 2. Split into migrations if desired
-- 3. Backfill or transform existing v1 data
