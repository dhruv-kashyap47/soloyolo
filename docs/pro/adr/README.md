# Architecture Decision Records — SoloYolo Pro

This is the Sprint 0 ADR set for SoloYolo Pro. Every decision here is taken from `TASKPRO.md` (Revision 3), the implementation source of truth. These decisions are locked: reopening one requires a new decision entry in TASKPRO, not an edit to an ADR. The ADR set is a Sprint 0 deliverable (§14).

## Status and verification conventions

- Every ADR has status **Accepted — Sprint 0**.
- Verification markers follow the TASKPRO legend (§Legend):
  - **[Confirmed]** — verified from source or provider documentation.
  - **[Decision]** — chosen for this product; do not reopen without a new decision entry.
  - **[Assumption]** — believed true; must be verified in Sprint 0/1.
  - **[Open]** — unresolved; must close before the dependent sprint.
- Assumptions and open items in these ADRs map to the Sprint 0 spikes and the open-questions list (§14, §17). They are recorded, not invented.

## Index

| ADR | Title | Decision | Verification to close |
|---|---|---|---|
| [0001](0001-pages-plus-separate-worker.md) | Cloudflare Pages front end with a separate Hono Worker API | Static Pages (free site, marketing, `/app/`, `/approve/`) plus one Hono Worker at `api.soloyolotools.com`; no Astro SSR; no five apps. | CORS, cross-subdomain cookie, and route-specific CSP approach confirmed in Sprint 0. |
| [0002](0002-turso.md) | Turso (libSQL) through Drizzle as the single database | One Turso database via `@libsql/client/web` + Drizzle; shared schema with `workspace_id`; CI migrations; nightly backup to Tigris. | Primary region `aws-eu-west-1` latency; free-plan limits; revisit after 20 workspaces. |
| [0003](0003-tigris.md) | Tigris private bucket with presigned URLs for files | Private bucket, `files.soloyolotools.com`, presigned PUT/GET, 10 MB/file and 50 MB/workspace, allowlisted types, no virus scan at launch. | Workers presigning spike; custom-domain behavior; R2 fallback if needed. |
| [0004](0004-google-only-auth.md) | Google-only authentication with opaque server-side sessions | Google OAuth 2.0/OIDC authorization-code flow with PKCE; hashed 256-bit opaque session cookie; no passwords or email provider. | First-cohort geography/non-Google demand; OAuth clients and cross-subdomain cookie in Sprint 0. |
| [0005](0005-dodo.md) | Dodo Payments as merchant of record | Hosted checkout via top-level navigation; $9/month and $90/year; internal trial is not a Dodo subscription; verified idempotent webhooks; portal. | India entity KYC, fee schedule (model 5% + fixed), subscription/on-hold semantics, live low-value transaction. |
| [0006](0006-internal-trial.md) | Internal user-owned 14-day trial, separate from Dodo | 14 days, no card, stored on `users`, set once, never reset; entitlement order paid > grace > trial > read-only; pure resolver with tests. | Sprint 5 entitlement state-machine and no-reset tests. |
| [0007](0007-multi-currency.md) | Multi-currency reporting with cached Frankfurter v2 FX snapshots | Workspace base currency immutable after first transaction; integer minor units; FX snapshots per billable record; daily cached Frankfurter v2 with stale flag and manual override. | Required pair coverage (INR/AED), rate direction, `expand=providers`, caching and fallback spike. |
| [0008](0008-no-email-notifications.md) | No email notifications at launch — copy the approval link | No email sending; freelancer copies the link; in-app pending approvals/overdue blockers are reminders; email is a Sprint 7 candidate. | Track approval completion rate to inform the Sprint 7 email decision. |

## Source

All decisions, tradeoffs, and verification items are drawn from `TASKPRO.md`, Revision 3, including §5.14 (tradeoffs recorded), §14 (Sprint 0), §16 (decision log), and §17 (open questions and assumptions).
