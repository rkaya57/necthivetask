# Nectar (NECT) Security Hardening Checklist

## 1. Purpose

This document is the security baseline for taking the current repository toward a production-ready `NECT` platform on `Terra Classic`.

It covers:

- app security
- backend security
- database security
- wallet and signing security
- smart contract security
- operational security

This is not optional polish.

The current repo contains multiple patterns that are acceptable for a prototype but unsafe for production token operations.

## 2. Current High-Risk Findings

These issues are visible in the current codebase and should be treated as blockers before production launch.

### 2.1 Frontend-Exposed Supabase Credentials

File:

- [js/config.js#L19](C:/ustc-hive-task/js/config.js#L19)

Risk:

- public client configuration is hardcoded into frontend code
- encourages misuse of direct client writes
- increases blast radius if RLS is weak

Required action:

- move all privileged operations behind a secure backend or serverless function layer
- keep only safe public client configuration if absolutely necessary
- re-issue keys if current ones were real and exposed

### 2.2 Plaintext Password Storage Pattern

File:

- [supabase-setup.sql#L10](C:/ustc-hive-task/supabase-setup.sql#L10)

Risk:

- catastrophic if used in production
- incompatible with acceptable auth hygiene

Required action:

- remove plaintext password fields from application schema
- use Supabase Auth or an equivalent managed auth system
- rotate any accounts created under the old model

### 2.3 Overly Broad RLS Policy

File:

- [supabase-setup.sql#L161](C:/ustc-hive-task/supabase-setup.sql#L161)

Risk:

- can allow users to update records they should not control
- creates privilege escalation and corruption risk

Required action:

- rewrite all RLS rules table by table
- apply least privilege
- test policies with normal user, moderator, admin, and service roles

### 2.4 Centralized Withdrawal Bot Pattern

File:

- [api/auto-withdraw.js#L10](C:/ustc-hive-task/api/auto-withdraw.js#L10)

Risk:

- single mnemonic compromise can destroy treasury funds
- current flow is not suitable for a tokenized production platform

Required action:

- retire this withdrawal architecture
- replace with on-chain claim logic and multisig-controlled treasury flows

### 2.5 Current Contract Not Production-Ready

File:

- [contracts/hive-rewards/src/lib.rs](C:/ustc-hive-task/contracts/hive-rewards/src/lib.rs)

Risk:

- hardcoded to `uusd`
- not aligned with `NECT`
- currently fails compile checks

Required action:

- do not reuse this contract for NECT
- build fresh CW20-centered contracts

## 3. Security Priorities by Layer

Security work should be done in this order:

1. secrets and auth
2. database access control
3. contract authorization
4. treasury and signing controls
5. event reconciliation and monitoring
6. frontend abuse resistance

## 4. Secrets and Environment Security

### Checklist

- [ ] remove all real secrets from committed files
- [ ] rotate exposed Supabase keys if they were active
- [ ] move admin-only credentials to server-side environment variables only
- [ ] keep separate secrets for dev, testnet, and mainnet
- [ ] do not store private keys or mnemonics in repository files
- [ ] do not store mnemonics in `.env` on production hosts unless protected by a secret manager
- [ ] prefer HSM, hardware wallet, or multisig signing for treasury-sensitive operations
- [ ] document key ownership and recovery procedures

### Minimum rule

No production treasury key should ever live as a casual environment variable on an always-on app server if that can be avoided.

## 5. Authentication and Authorization

### Authentication Checklist

- [ ] migrate to Supabase Auth or equivalent managed auth
- [ ] remove any custom password columns
- [ ] enforce email verification for privileged actions
- [ ] add session expiration and refresh token handling
- [ ] add login rate limiting
- [ ] add IP and device anomaly logging for admin sessions

### Authorization Checklist

- [ ] separate roles clearly: `user`, `moderator`, `admin`, `partner`, `service`
- [ ] no frontend-only admin checks
- [ ] all admin mutations must be enforced server-side
- [ ] service role credentials must never be reachable from client code

## 6. Database Hardening

### Schema Rules

- [ ] no plaintext passwords
- [ ] no mixed HP and token balances
- [ ] use immutable ledgers for HP
- [ ] use cache tables for on-chain mirrors instead of pretending DB is canonical

### RLS Checklist

- [ ] disable broad public update policies
- [ ] define RLS per table, not by guesswork
- [ ] users can only mutate their own allowed profile fields
- [ ] users cannot insert epoch allocation rows
- [ ] users cannot insert hp ledger rows directly
- [ ] only service role can write epoch and chain mirror tables
- [ ] moderators can read submissions, not treasury secrets
- [ ] admin-only financial and campaign write actions must be explicit

### Operational Checklist

- [ ] enable PITR or equivalent backups
- [ ] define retention policy for audit logs
- [ ] create migration rollback procedures
- [ ] run schema changes first in dev, then testnet, then main

## 7. Backend and API Hardening

### API Design Checklist

- [ ] do not allow direct client writes for sensitive financial records
- [ ] move epoch finalization to backend jobs
- [ ] validate all request payloads strictly
- [ ] add server-side authorization on every protected endpoint
- [ ] add request rate limiting
- [ ] add structured audit logs for admin actions

### Job Security Checklist

- [ ] separate cron or worker jobs from public API surface
- [ ] sign or verify epoch allocation batches before on-chain submission
- [ ] record job status, tx hash, and error messages
- [ ] prevent duplicate batch submissions

### Abuse Controls

- [ ] duplicate-account detection
- [ ] suspicious wallet clustering detection
- [ ] submission spam throttling
- [ ] referral abuse monitoring
- [ ] proof replay detection

## 8. Frontend Hardening

### Client Security Checklist

- [ ] remove any privileged business logic from the client
- [ ] never trust frontend-calculated balances
- [ ] never trust frontend role flags
- [ ] sanitize all rich text or user-generated content
- [ ] validate and normalize wallet addresses
- [ ] protect against reflected and stored XSS
- [ ] apply CSP headers where deployment supports it
- [ ] use secure cookie/session settings where applicable

### UX Safety Checklist

- [ ] show chain, wallet, and contract addresses clearly before signing
- [ ] label liquid, locked, and claimable balances separately
- [ ] show human-readable claim previews before user signs
- [ ] warn users before irreversible actions

## 9. Wallet and Signing Security

### Wallet Integration Checklist

- [ ] rebuild wallet adapter for CW20 flows
- [ ] verify chain ID explicitly before sending tx
- [ ] prevent tx creation on wrong network
- [ ] show contract address and method summary before sign
- [ ] verify post-transaction result and persist tx hash

### Signing Policy

- [ ] no hot wallet for long-term treasury custody
- [ ] multisig required for treasury releases
- [ ] multisig required for contract ownership transfers
- [ ] contract ownership should be migrated away from a personal wallet
- [ ] pause authority should be narrow and documented

## 10. Smart Contract Hardening

### General Contract Checklist

- [ ] use fresh contracts for `NECT`
- [ ] include contract versioning with `cw2`
- [ ] implement explicit owner checks
- [ ] avoid hidden fallback logic
- [ ] emit events for every critical action
- [ ] validate all addresses on input
- [ ] validate all bps math and ensure totals equal expected bounds
- [ ] reject invalid lock durations
- [ ] prevent double claims
- [ ] test pause behavior carefully

### `nect-token`

- [ ] mint authority tightly restricted or disabled
- [ ] max supply enforced
- [ ] burn path tested
- [ ] no admin drain path

### `nect-locker`

- [ ] only accepted token is `NECT`
- [ ] invalid receive hooks rejected
- [ ] no early unlock in v1
- [ ] unlock only after maturity
- [ ] lock power math deterministic and tested

### `nect-rewards-escrow`

- [ ] only authorized backend signer can submit epoch batches
- [ ] same epoch allocation cannot be claimed twice
- [ ] liquid/locked split must be exact
- [ ] locker routing failure must revert safely
- [ ] batch overwrite rules must be strict

### `nect-vesting`

- [ ] cliff must be enforced
- [ ] linear vesting math must be tested on edge timestamps
- [ ] overclaim impossible
- [ ] revocation only if explicitly allowed

### `nect-treasury-controller`

- [ ] fee bps must sum to `10000`
- [ ] treasury release only by authorized role
- [ ] burn behavior must be transparent
- [ ] all routing emits accounting attributes

## 11. Contract Testing and Review

### Test Checklist

- [ ] unit tests for every execute path
- [ ] negative tests for all authorization checks
- [ ] edge-case tests for time-based vesting and unlocks
- [ ] integration tests for escrow -> locker flow
- [ ] fuzz or property-style tests for arithmetic invariants where practical

### Review Checklist

- [ ] internal code review before deployment
- [ ] line-by-line privilege review
- [ ] external review or audit before mainnet treasury exposure
- [ ] deployment addresses verified by more than one operator

## 12. Treasury Security

### Treasury Checklist

- [ ] define treasury ownership structure
- [ ] use multisig wallet for treasury-owned funds
- [ ] define signer threshold
- [ ] define emergency replacement procedure
- [ ] separate operational wallet from treasury wallet
- [ ] separate liquidity wallet from treasury wallet
- [ ] record every treasury action in audit logs and public reporting

### Treasury Segmentation

Recommended wallets:

- treasury reserve wallet
- liquidity wallet
- buyback execution wallet
- contract admin or migration wallet

No single wallet should hold every responsibility.

## 13. Monitoring and Observability

### Monitoring Checklist

- [ ] track failed claims
- [ ] track failed epoch batch submissions
- [ ] track unusual lock creation spikes
- [ ] track admin login anomalies
- [ ] track sponsor payment anomalies
- [ ] track large treasury movements
- [ ] track chain sync lag for mirror tables

### Alerts

Set alerts for:

- repeated failed claim txs
- unexpected treasury outflows
- duplicate epoch submission attempts
- sudden increase in rejected proofs
- chain mirror sync failures

## 14. Incident Response

### Preparation Checklist

- [ ] define incident severity levels
- [ ] document who can pause which contracts
- [ ] document communication flow
- [ ] maintain backup operator access
- [ ] define when to freeze sponsor campaign creation
- [ ] define how to handle wrong epoch submission

### Runbooks to Prepare

- contract pause runbook
- treasury compromise runbook
- backend key leak runbook
- database credential rotation runbook
- wrong reward allocation rollback plan

## 15. Deployment Security Gates

Before testnet:

- [ ] no plaintext passwords
- [ ] no hardcoded production secrets
- [ ] basic RLS fixed
- [ ] contracts compile and test

Before mainnet:

- [ ] contract suite tested end-to-end
- [ ] multisig live
- [ ] production secrets rotated
- [ ] audit or structured external review completed
- [ ] epoch processor tested on dry runs
- [ ] monitoring and alerting live
- [ ] emergency contact and runbook ready

## 16. Public Transparency Commitments

Security is also about trust and communication.

Recommended public commitments:

- publish token allocations
- publish vesting addresses or clear proofs
- publish contract addresses
- publish treasury policies
- publish buyback and burn reporting cadence

## 17. Minimum Blockers Before Launch

Do not launch if any of these remain unresolved:

- real secrets exposed in repo or client
- plaintext password schema still active
- weak RLS allowing unauthorized writes
- treasury controlled by a single casual hot wallet
- contract authorization not fully tested
- epoch claim flow not tested end-to-end

## 18. Final Rule

If a piece of logic can move funds, mint supply, change allocations, or alter user balances, it must satisfy all four:

- authenticated
- authorized
- logged
- test-covered
