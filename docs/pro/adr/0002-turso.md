# ADR-0002: Turso (libSQL) through Drizzle as the single database

- **Status:** Accepted — Sprint 0
- **Owner:** SoloYolo Pro

## Context

Pro needs relational storage for users, sessions, workspaces, clients, engagements, allowance lines, billing periods, usage, versions, revision rounds, change requests, approval links and decisions, blockers, attachments, subscriptions, webhook events, audit events, FX rates, and product events (§6.2). No database exists today (§2.1).

The non-negotiable architecture permits no second database, no queues, no Durable Objects, and no new paid vendors at launch; the Worker may stay on the free plan, with the existing Cloudflare Workers $5 plan as the only allowed upgrade (architecture header). Turso supports `@libsql/client/web` on Workers and Drizzle (§2.6).

## Decision

- Use **Turso (libSQL) as the single database**, accessed from the Worker via `@libsql/client/web` and `drizzle-orm/libsql`, with one shared schema and `workspace_id` on every tenant table (§5.5, §6.1, §6.2).
- Single primary region: **[Assumption]** `aws-eu-west-1` (Ireland) as a UK/EU/India/US-East compromise. Revisit after the first 20 workspaces; if the first cohort is India-heavy, move to `aws-ap-south-1` before launch (§5.5).
- Use batch statements for multi-write operations (usage/version/round plus period allowance totals; approval decision plus change request plus audit) (§5.5).
- Generate migrations with `drizzle-kit`, review them in a PR, and apply them through a CI migration job with a `__migrations` journal. Never auto-migrate from a request handler (§5.5, §6.6).
- Store money as integer minor units, time as integer minutes, timestamps as integer epoch milliseconds in UTC, and FX rates as decimal strings — no floats (§6.1).
- Take a nightly compressed logical backup to Tigris under the `backups/` prefix with 7-day retention; prefer provider point-in-time backups if included (§5.5, §12.5).

## Consequences

**Positive**

- Portability over D1 is the recorded tradeoff; one database and one schema keep tenant isolation and tests simple (§5.14, §6.8).
- Batched writes support the API p95 target of under 500 ms (§3.2, §5.5).
- Drizzle provides typed repositories; backups reuse the already-selected Tigris bucket (§5.5, §12.5).

**Negative**

- Adds a vendor and a region decision relative to D1; region latency is an assumption until measured from a Worker (§5.14, §14).
- A single database is a failure point: if Turso is unavailable, the API returns 503 while the free site stays up (§12.5).
- Requires disciplined migration and backup-restore practice before launch (§6.6, §13.9).

## Alternatives rejected

- **Cloudflare D1** — native to Workers, but the recorded tradeoff selects Turso for portability at the cost of an extra vendor/region choice (§5.14, §16 D-09).
- **A second database, database-per-tenant, or multi-region deployment** — explicit non-goals (§1.6).
- **Queues, Durable Objects, or Workflows** — none at launch; Cron Triggers are used for background jobs (§5.11, architecture header).

## Verification / confirmation status

- **[Confirmed]** Turso supports `@libsql/client/web` on Workers and Drizzle (§2.6).
- **[Assumption]** `aws-eu-west-1` gives acceptable p95 latency; measure from a Worker in Sprint 0 and revisit after 20 workspaces. If the cohort is India-heavy, switch to `aws-ap-south-1` before launch (§5.5, §14, §17).
- **[Open]** Confirm Turso free-plan limits (§17).
- **[Decision]** Turso is locked as the database (§16 D-09), with the default data region locked (§16 D-21).

## TASKPRO section references

§1.6, §2.1, §2.6, §3.2, §5.5, §5.11, §5.14, §6.1, §6.2, §6.6, §6.8, §12.5, §14 (Sprint 0), §15, §16 (D-09, D-21), §17.
