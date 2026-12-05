# ADR-0006: Internal user-owned 14-day trial, separate from Dodo

- **Status:** Accepted — Sprint 0
- **Owner:** SoloYolo Pro

## Context

There is no permanent free account: the 14-day no-card trial is the only free Pro access, and all existing tools stay free forever (§1.3). The trial belongs to the user, not the workspace, and there is one active workspace per user at launch (§1.4, §6.10). Dodo subscription begins only at paid conversion (§5.8); Dodo does offer card-optional trials (§2.6).

## Decision

- Store the trial on `users`: set `trial_started_at` once when the first workspace is created, with `trial_ends_at = trial_started_at + 14 days`. It is never reset by deleting a workspace, signing out, or creating another workspace (§1.4, §6.2, §6.10).
- The trial is **not** a subscription row. Dodo subscriptions exist only after paid conversion; `subscriptions` holds only paid-provider states (§5.8, §6.2).
- Resolve entitlements server-side in this order: active paid with period not ended → `pro`; canceled but period not ended → `pro_until_period_end`; past due within grace → `pro_grace`; no paid subscription and trial active → `trial`; otherwise `read_only`. A paid subscription always outranks a trial (§5.8, §6.10).
- After expiry the workspace becomes read-only, data is retained, and checkout reactivates it. Read-only permits sign-in, viewing, exporting, billing/portal, and account deletion; it blocks all writes (clients, engagements, allowances, usage, versions, revisions, change requests, approval links, blockers, files) (§1.4, §5.8, §6.10).
- Apply abuse controls: one trial per Google identity (`google_sub`), rate limits, and optional Turnstile. Account deletion may retain a pseudonymous Google subject or keyed hash and minimal billing references solely for trial integrity, fraud prevention, and legal obligations, with disclosure in the privacy policy (§1.4, §6.10, §8.7).
- Implement the entitlement resolver as a pure function with unit tests; expose it through `/me` and `/entitlements`; never trust a client-side `isPro` flag (§5.8, §7.2, §8.6).

## Consequences

**Positive**

- The recorded tradeoff is better activation with no card and trial logic that remains ours (§5.14).
- User-level ownership prevents trial reset through workspace deletion, with a database-enforced one-workspace limit (§6.10, §16 D-28, D-29).
- Clean separation from Dodo state makes entitlement transitions testable and server-enforced (§5.8, §13.2).

**Negative**

- We own trial, abuse, and entitlement logic plus its tests rather than delegating to a provider (§5.14).
- Abuse is limited by Google identity, rate limits, and optional Turnstile; it is not eliminated (§1.4, §15).
- A read-only workspace may frustrate users until they convert, so expiry messaging and export access matter (§5.8, §6.10).

## Alternatives rejected

- **Dodo card-optional trial** — rejected: the internal trial gives better activation and keeps the logic in our code (§5.14; Dodo's support for it is confirmed but unused at launch, §2.6).
- **A permanent free account or workspace-owned trial** — rejected: no permanent free account, and the trial is user-level (§1.3, §16 D-06, D-29).
- **Client-side entitlement flag** — rejected: enforcement must be server-side on every paid feature (§5.8, §8.6).

## Verification / confirmation status

- **[Confirmed]** Product rules are locked: 14 days, no card, user-owned, set once, never reset, paid outranks trial (§1.4, §6.10, §16 D-06, D-08, D-29).
- **[Confirmed]** Dodo documents card-optional trials as available (§2.6) — deliberately not used at launch.
- **[Decision]** Internal trial over Dodo trial is a recorded tradeoff (§5.14).
- **[Open]** Implement and verify the entitlement state machine, one-trial-per-user, and no-reset-after-deletion tests in Sprint 5 (§14); no launch-blocking vendor assumption applies to this decision.

## TASKPRO section references

§1.3, §1.4, §3.3, §5.8, §5.14, §6.2, §6.10, §7.2, §8.6, §8.7, §13.2, §14 (Sprint 5), §15, §16 (D-06, D-08, D-28, D-29).
