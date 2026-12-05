# SoloYolo Pro — Implementation Source of Truth

**Status:** Planning locked; Sprint 0 in progress — document deliverables and local spikes done and verified; provider accounts and staging spikes pending (see §14 and `docs/pro/sprint-0/spike-results.md`).
**Revision:** 3 — technical consistency audit + Frankfurter v2 FX source locked.
**Product:** SoloYolo — free freelancer tools + affordable Pro workspace.
**Repository:** `soloyolo` (Astro static site, deployed on Cloudflare Pages).
**Primary domain:** `https://soloyolotools.com`.
**Pro domain:** served from `/app/` on the same site; API on `https://api.soloyolotools.com`.

This file is the implementation source of truth. Update the checkboxes and decision log as work lands. Do not silently change a locked decision; add a new decision entry and record the tradeoff.

**Non-negotiable architecture**

- Frontend: Cloudflare Pages (existing static Astro site).
- API: one Cloudflare Worker running Hono, at `api.soloyolotools.com`.
- Database: Turso (libSQL) through Drizzle.
- Files: Tigris, private bucket, presigned URLs.
- Payments: Dodo Payments as merchant of record.
- No new paid vendors at launch. No second database, no queues, no Durable Objects, no separate auth vendor. The Worker can stay on the free plan; if CPU limits require it, the existing Cloudflare Workers $5 plan is the only allowed upgrade.

**Non-negotiable free-site invariants**

- Every existing free tool keeps its current URL, behavior, formula, content, and local-only data handling.
- Free tools never require an account, email, or upload.
- Free pages keep their existing consent-gated ads and analytics.
- The Pro app and approval pages carry no ads and no GTM.
- Existing SEO URLs stay canonical; app/approval routes stay `noindex` and out of the sitemap.
- Privacy copy is scoped precisely: “free tools are local-only” remains true; “no account anywhere” is replaced by “no account for free tools; Pro is an opt-in cloud workspace.”

**Legend**

- `[Confirmed]` — verified from source or provider documentation.
- `[Decision]` — chosen for this product; do not reopen without a new decision entry.
- `[Assumption]` — believed true, must be verified in Sprint 0/1.
- `[Open]` — still unresolved; must be closed before the dependent sprint.

**Revision changes (technical audit + FX lock)**

- Replaced the single engagement allowance with `engagement_allowances` and per-period `billing_period_allowances`.
- Added `engagement_versions` for writer drafts/deck versions (latest-wins) and `revision_rounds` (cumulative).
- Defined billing invariants so automatic overage is informational only; approved change requests are the only billable extras.
- Replaced the single-use `approvals` table with `approval_links` + `approval_decisions`, supporting regeneration, revocation, expiry, and audit history.
- Clarified one active workspace per user, one trial per user, and the paid-vs-trial entitlement order.
- Kept Cloudflare Pages + Worker + Turso + Tigris unchanged.
- Kept free tools, SEO URLs, local-only privacy, ads, and analytics behavior unchanged.
- Selected Frankfurter v2 (`https://api.frankfurter.dev`) as the FX source, cached in Turso. Do not self-host the Ruby/Docker service at launch; that would add paid infrastructure.

---

## 1. Product vision and business model

### 1.1 Positioning

**Free:** the existing privacy-first calculators and document generators. No registration, no upload, ad-supported, SEO-driven, browser-local.

**Pro:** an affordable workspace that protects freelancers from scope creep. It tracks what was included, what was delivered, what the client approved, and what is billable extra.

**One-line promise:** *Protect your scope. Get paid for the extra work.*

**Do not position Pro as:** accounting software, a project-management suite, a time tracker, an invoicing clone, or an AI assistant.

### 1.2 Target customers

Launch with two beachheads that share the same retainer engine:

1. **Freelance web developers and designers** — WordPress/Webflow maintenance plans, client change requests, monthly allowances, additional work.
2. **Social media managers and consultants** — monthly retainers, deliverable/hour allowances, consumed vs included work, overage.

Why this pair:

- Both have recurring monthly client relationships, so the value repeats every month.
- Both have a clear monetary event: an extra change, extra hours, or an over-limit deliverable.
- Both map to the **retainer / change budget** template, so the MVP serves two audiences with one core workflow.
- The existing retainer-pricing calculator is a natural acquisition path.
- Writers and presentation designers are addressed by the **fixed-scope meter** template and by later landing pages; they are not a separate codebase.

### 1.3 Free vs Pro

| | Free | Pro |
|---|---|---|
| Existing calculators/generators | Yes, unchanged | Yes, unchanged |
| Registration | Never required | Google sign-in required |
| Data location | Browser only | Cloud workspace |
| Ads | On free pages | No ads inside `/app` or `/approve` |
| Clients/projects | Local desk names only | Full client and engagement workspace |
| Scope/usage/overage ledger | No | Yes |
| Change requests | No | Yes |
| Client approval links | No | Yes |
| Files/attachments | Local logo only | Tigris-backed attachments |
| Multi-currency reporting | No | Yes, with FX snapshots |
| Exports | Print from free tools | CSV + print-friendly report |
| Trial | N/A | 14 days, no card |
| Price | Free | $9/month or $90/year |

**Decision:** no permanent free account. The 14-day trial is the only free Pro access. All existing tools remain free forever.

**Decision:** one active workspace per user at launch. `workspaces.owner_user_id` is unique among non-deleted workspaces. `workspace_members` still exists so team roles can be added later without a schema rewrite.

**Privacy scope:** the free tools remain browser-local and account-free. Pro is a separate, opt-in cloud workspace. Legal copy must say this explicitly instead of claiming the whole site has no account or server.

### 1.4 Pricing and trial

- **Monthly:** $9 USD.
- **Annual:** $90 USD (two months free).
- **Trial owner:** the trial belongs to the **user**, not the workspace.
- **Trial start:** set once, when the first workspace is created.
- **Trial length:** 14 days, no card.
- **Trial expiry:** workspace becomes read-only; data is retained; checkout reactivates.
- **Trial reset:** never. Deleting a workspace, signing out, or creating another workspace does not restart the trial.
- **Trial abuse controls:** one trial per Google identity (`google_sub`), rate limits, optional Turnstile.
- **Grandfathering:** optional launch price for early users; decide before public launch.

### 1.5 Success metrics

Track only aggregate, non-PII product events:

- Signup → first client → first engagement → first usage entry.
- First approval link sent.
- First approval decided.
- Trial → paid conversion.
- Monthly active workspaces.
- Approval completion rate.
- Average billable extras identified per workspace.
- Free-tool → Pro CTA click-through.

Do not send client names, notes, amounts, file names, or document contents to analytics.

### 1.6 Non-goals for launch

- No AI features.
- No native mobile app.
- No team accounts or roles beyond a single owner.
- No client accounts.
- No full invoicing, accounting, tax calculation, or bookkeeping.
- No time tracker or automatic screenshots.
- No Slack/QuickBooks/Xero/Stripe integrations.
- No email notifications or reminders.
- No service worker/PWA.
- No multi-region database or database-per-tenant.
- No five separate applications.

---

## 2. Existing codebase audit

### 2.1 Stack

- Astro 7.4 static output.
- Preact 11 islands.
- Tailwind CSS v4 with design tokens in `src/styles/global.css`.
- TypeScript strict.
- `decimal.js` for money maths.
- Zod for build-time content validation; Zod is not shipped to the browser.
- Vitest unit tests, Playwright E2E, axe, Lighthouse.
- Cloudflare Pages deployment from `dist/`.
- No backend, database, auth, session, or server-side storage.
- No Astro Cloudflare adapter.

### 2.2 What ships today

- 8 calculators: hourly rate, freelance rate, project profit, markup vs margin, payment fee, VAT/GST/sales tax, retainer pricing, break-even.
- 4 generators: invoice, quote, receipt, payment reminder.
- 15 country invoice pages across US, UK, CA, AU, DE, CH, IN, AE.
- Country comparison hub and e-invoicing/record-keeping resource page.
- Tools hub, calculators hub, generators hub, about, contact, privacy, terms, disclaimer, 404.
- 39 indexable routes documented.
- Sitemap index + stable `sitemap.xml`, robots.txt, canonical URLs, JSON-LD, OG images.
- AdSense slots wired but not live; consent-gated; fail-closed CSP allowlist.
- GTM/GA4 consent-gated; Consent Mode v2 defaults denied.
- Local business profile, logo downscaling, print log, saved clients, recents, pins, region, rate, weekly tracker, timer.
- Strict hash-based CSP, HSTS, nosniff, referrer policy, permissions policy, frame denial.
- CI: secret scan, dependency audit, typecheck, lint, unit tests, build, E2E, Lighthouse, uptime.

**Documented test baseline:** 676 unit tests, 859 E2E checks, 90% branch floor per calculator/generator module. These were not re-run during this audit.

### 2.3 Reusable assets

| Asset | Reuse |
|---|---|
| Design tokens, buttons, cards, forms, print CSS | Reuse in the Pro app; do not create a second visual language. |
| `NumberField`, `TextField`, `SelectField`, `CurrencySelect` | Reuse for Pro forms. |
| `src/lib/finance/*`, `src/lib/formatting/*` | Reuse decimal, percent, currency, date, number helpers. |
| Country configs (`src/lib/countries/*`) | Reuse currency and tax terminology where relevant; do not treat as a tax engine. |
| Document totals engine | Reuse for summaries and future invoice hand-off; do not turn it into a document database. |
| Local business profile and saved clients | Import into Pro after explicit consent. |
| `SEO.astro`, JSON-LD, sitemap, OG pipeline | Reuse for Pro marketing pages. |
| Consent model and security checks | Reuse the discipline; keep GTM out of the app. |
| Test culture and CI gates | Extend; do not bypass. |

### 2.4 Required changes to the existing site

- Replace the “toolkit, not a subscription” and “no paid tier” copy with an honest free-plus-Pro story.
- Scope existing privacy claims precisely: free tools remain local-only and account-free; Pro is an opt-in cloud workspace.
- Update About, home FAQ, privacy policy, terms, disclaimer, and `SECURITY.md`.
- Add a Pro/Workspace navigation item and contextual CTAs.
- Add `/pro/*` marketing pages and `/app/*` + `/approve/*` application shells.
- Exclude `/app/*` and `/approve/*` from the sitemap and indexing.
- Add route-specific `_headers` for app/approval CSP and `X-Robots-Tag: noindex`.
- Update production checks that currently require GTM on every HTML page and reject any noindex.
- Add API worker deployment and CI.
- Keep all existing free URLs, formulas, content, and print flows intact.

### 2.5 Technical debt and constraints

- `package.json` still uses the legacy name `ledgerly-tools`.
- The global stylesheet is large (~142 KB source); app UI must reuse tokens rather than add a parallel system.
- `DocumentGenerator.tsx` is large and intentionally monolithic; do not refactor it just for Pro.
- Local storage keys are not uniformly versioned; import must parse defensively.
- The strict CSP has `connect-src 'self'`, `frame-src 'none'`, and `worker-src 'none'`.
- Production build checks assume one GTM tag per page and no accidental noindex.
- No app error monitoring today.
- No email provider today.
- No existing payments or subscription code.

### 2.6 Confirmed facts vs assumptions

**Confirmed from source/docs:**

- The free site is static, client-side, and has no backend.
- Free tools write only to `localStorage`.
- The site promises “no account” and “no server” in multiple places.
- Ads and analytics are consent-gated and fail closed.
- Deployment is Cloudflare Pages via GitHub Actions.
- Dodo Payments documents Cloudflare Workers webhook support, card-optional trials, India GST, and merchant-of-record tax handling.
- Tigris supports S3-compatible presigned URLs.
- Turso supports `@libsql/client/web` on Workers and Drizzle.
- Frankfurter v2 is free for commercial use, needs no API key, has no monthly quota, encourages caching, and has no SLA. The public API is `https://api.frankfurter.dev`; the source is MIT-licensed at `lineofflight/frankfurter`.
- Frankfurter returns reference/mid rates, not live trading quotes. It is appropriate for reporting, not tax/accounting compliance.

**Assumptions to verify in Sprint 0/1:**

- Dodo accepts the Indian operating entity and completes KYC.
- Dodo’s current fee schedule is acceptable; model 5% + fixed fee until confirmed.
- Tigris presigned URL generation works on Workers with the chosen SDK or `aws4fetch`.
- Turso’s chosen primary region gives acceptable p95 latency.
- All required currency pairs (especially INR, AED and the eight market currencies) are covered by Frankfurter’s blended feed; otherwise use a provider-specific query or manual override.
- The first cohort is not dominated by non-Google users.
- Current free-site traffic can support Pro conversion.

---

## 3. Finalized requirements

### 3.1 Functional requirements

**Free site**

- All existing calculators/generators remain free and unchanged.
- No registration, no email gate, no paywalled result.
- Ads remain consent-gated on free pages.
- Existing SEO URLs remain canonical.

**Pro workspace**

- Google sign-in only.
- One owner and one active workspace per user at launch.
- Create/edit/archive clients.
- Create/edit/archive engagements from two templates:
  - Retainer / change budget.
  - Fixed-scope project meter.
- An engagement may have **one or more allowance lines**, each with its own unit, included quantity, rate basis, overage rate, and optional rollover:
  - Retainer examples: `minutes` + `requests`; `minutes` + `rounds`.
  - Writer examples: `words` + `rounds`.
  - Deck examples: `slides` + `rounds`.
- Log base usage against a specific allowance line:
  - Additive units: minutes and requests.
  - Latest-wins units: words and slides (the newest draft/deck version replaces the previous delivered count).
  - Cumulative units: revision rounds, tracked as individual round records.
- Store writer draft snapshots and deck version history without uploading the manuscript/deck by default.
- Create change requests against a specific allowance line, with quantity, rate, amount, and description.
- Create, regenerate, revoke, and expire secret approval links for a single change request.
- Keep immutable approval decisions and a full link lifecycle audit trail.
- Client can approve or decline without an account.
- Record blockers and revised due dates.
- See a summary per allowance line: included, carry, base used, remaining, unbilled overage, approved extras, and billable amount.
- Treat automatic overage as an **estimate only**; it is not billable until an approved change request covers it. This prevents double counting.
- Multi-currency reporting with base-currency equivalents and FX snapshots.
- Upload small proof files (PDF/images) to Tigris.
- Export CSV and print a client-friendly summary.
- 14-day no-card trial, then paid subscription via Dodo.
- Read-only mode after trial/subscription expiry.
- Account data export and deletion.

### 3.2 Non-functional requirements

- Tenant isolation is mandatory and tested.
- API p95 under 500 ms at normal load; DB queries batched.
- App LCP under 2.5 s on mobile; INP under 200 ms.
- App and approval pages meet WCAG 2.2 AA; axe-clean.
- No PII, tokens, or document contents in logs.
- Strict CSP maintained; no `unsafe-inline`.
- All money persisted as integer minor units; all time persisted as minutes.
- All timestamps stored in UTC; workspace timezone used for display.
- Backups tested before launch.
- Free-site tests and SEO checks remain green.

### 3.3 Launch scope

**Must ship**

- Google auth, session, workspace.
- Clients, engagements, multiple allowance lines, periods, usage.
- Retainer/change budget template.
- Fixed-scope template.
- Writer draft snapshots and deck version history.
- Revision-round tracking.
- Change requests with approval-link lifecycle (create, regenerate, revoke, expire, decide).
- Immutable approval decisions and audit history.
- Blockers/revised dates.
- Multi-currency summaries.
- Tigris attachments.
- CSV and print summary.
- Dodo checkout/webhooks/entitlements/customer portal (the trial is internal, not Dodo).
- Pro marketing pages and free-site CTAs.
- Legal/privacy/security updates.
- Monitoring, backups, runbook.

**Defer**

- Email notifications/reminders.
- Team invites/roles.
- Client accounts.
- Full invoicing.
- Integrations.
- PWA/native app.
- AI.
- Regional pricing/PPP.
- Advanced reporting/forecasting.

**If the schedule slips, cut in this order (never cut security or billing correctness):**

1. Deck preset → keep the fixed-scope engine and writer preset; add deck language later.
2. Multi-currency totals → one workspace currency; keep the schema fields but hide conversion.
3. Print report → CSV only.
4. Advanced exports/feedback items.
5. Email/notifications are already out.

Do **not** cut: tenant isolation, approval-link lifecycle, no-double-counting invariants, entitlement enforcement, Tigris file uploads (confirmed launch-blocking), backups, or free-site regression.

### 3.4 Acceptance principles

- A freelancer can go from Google sign-in to a sent approval link in under five minutes.
- A client can open a link on a phone and approve/decline in under 30 seconds.
- The approved extra appears in the summary and CSV without re-typing.
- No free tool changes behavior or loses SEO.
- No cross-workspace data is reachable by ID guessing.
- Trial and paid states are enforced server-side.

---

## 4. Product model: one workspace, two templates, five expressions

### 4.1 Why not five applications

The five proposed products share the same primitives: allowance, usage, period, revision/round, change request, approval, overage, and report. Five separate apps would duplicate clients, projects, billing, approvals, navigation, onboarding, and tests.

**Decision:** one app, one data model, two templates. The five names become template presets and marketing landing pages.

### 4.2 Core concepts

- **Workspace** — the tenant. One owner and one active workspace per user at launch.
- **Client** — the customer the freelancer serves.
- **Engagement** — a retainer or fixed-scope project.
- **Allowance line** — one budget within an engagement, with its own unit, included quantity, rate basis, overage rate, and rollover rule. An engagement can have many allowance lines.
- **Unit** — minutes, words, slides, requests, or revision rounds.
- **Measurement mode** — how delivered quantity is counted:
  - `additive`: every entry adds to the total (minutes, requests).
  - `latest`: the newest version replaces the previous delivered count (words, slides).
  - `cumulative`: every round adds to the total (revision rounds).
- **Billing period** — monthly retainer cycle or the whole project. Every engagement has at least one period.
- **Usage entry** — base delivery/consumption against a specific allowance line.
- **Version snapshot** — an immutable writer draft or deck version, used for latest-wins quantity.
- **Revision round** — one revision event against a rounds allowance.
- **Change request** — out-of-scope work against a specific allowance line, with quantity, rate, amount, and overage coverage.
- **Approval link** — a secret, expiring, revocable link for one change request.
- **Approval decision** — an immutable client decision (approved/declined) with a note.
- **Blocker** — what is waiting on the client, with a revised due date.
- **Summary** — per-allowance and total: included, carry, base used, remaining, unbilled overage, approved extras, billable total.

### 4.3 Template matrix

| Template | Typical allowance lines | Period | Primary audience | Status |
|---|---|---|---|---|
| Retainer / change budget | `minutes` + `requests`; or `minutes` + `rounds` | monthly | Web devs/designers, social/consultants | Launch |
| Fixed-scope project meter | `words` + `rounds`; or `slides` + `rounds`; or `minutes` + `requests` | project | Writers, deck designers, fixed-price projects | Launch |

An engagement has one or more allowance lines. The template only supplies defaults; the user can add or remove lines. This is required for writer/deck scopes and for retainers that include both hours and a deliverable/request count.

### 4.4 The five module expressions

| Proposed module | How it ships |
|---|---|
| Writer Scope Meter | Fixed-scope preset: `words` (latest-wins) + `rounds` (cumulative). |
| Website Change Budget | Retainer preset: `minutes` + `requests` (both additive). |
| Retainer Delivery Ledger | Retainer preset: `minutes` + `requests`, monthly, carryover. |
| Client Delay Ledger | Cross-cutting blockers on every engagement. |
| Deck Revision Budget | Fixed-scope preset: `slides` (latest-wins) + `rounds` (cumulative). |

### 4.5 Shared workflow

1. Sign in with Google.
2. Create workspace.
3. Add client.
4. Create engagement from a template.
5. Add or confirm the allowance lines (for example, 10,000 words + 2 rounds).
6. Log base usage against the relevant allowance line.
7. For writer/deck work, save a new version snapshot; the latest version sets the delivered count.
8. For revisions, log each revision round.
9. See unbilled overage per allowance line.
10. Create a change request for the overage or for new work.
11. Create/regenerate a secret approval link.
12. Client approves or declines.
13. Approved extras appear in the summary and CSV. Unbilled overage is reduced by approved coverage; no unit is billed twice.
14. Export CSV or print a report.
15. Bill the approved extra work using the free invoice generator or the freelancer’s own tool.

### 4.6 Billing and counting invariants

These rules are mandatory. They prevent the double-counting bug between automatic overage and approved change requests.

**Definitions**

- `base_allowance` = included quantity + opening carry for one allowance line in one period.
- `base_used` = delivered quantity counted against the base allowance:
  - additive: sum of usage entries.
  - latest: latest version quantity.
  - cumulative: count of revision rounds.
- `base_overage` = `max(0, base_used - base_allowance)`.
- `approved_extra_qty` = sum of approved change request quantities for that allowance line/period.
- `covers_overage_qty` = the part of an approved change request that offsets `base_overage`.
- `unbilled_overage` = `max(0, base_overage - sum(covers_overage_qty for approved change requests))`.
- `approved_extra_amount` = sum of approved change request amounts, grouped by currency and then converted to the workspace base currency using persisted FX snapshots.
- `requested_amount_minor = ceil(requested_qty / rate_basis_qty) * rate_minor`.
- `approved_amount_minor` is recomputed at approval from `approved_qty` and fixed forever.
- `billable_total` = `approved_extra_amount` at launch. **Automatic overage is never added to `billable_total`.**

**Invariants**

1. **One unit, one charge.** A delivered unit is either covered by the base allowance, covered by an approved change request, or remains unbilled overage. It is never both an automatic overage charge and an approved change request charge.
2. **Automatic overage is informational.** At launch, overage is an estimate shown to the user. It becomes billable only through an approved change request.
3. **Approved amount is immutable.** Once a change request is approved, its approved quantity and amount cannot be edited. A correction requires a new change request; the original decision remains in history.
4. **Declined/cancelled change requests never count.** Their amounts and coverage are excluded.
5. **Coverage cannot exceed approval.** `covers_overage_qty <= approved_qty`. The coverage effect is capped at the current overage; if later corrections leave excess coverage, flag it for manual review instead of rejecting the client’s decision.
6. **Coverage is period-scoped.** A change request cannot cover overage from another engagement, allowance line, or period.
7. **Later corrections do not rewrite approvals.** If a usage/version correction reduces the overage below an already-approved coverage, the approved amount stays. The UI flags the over-coverage for manual review; it never silently refunds or double-charges.
8. **Latest-wins units do not sum versions.** Writer words and deck slides use the latest version’s quantity; older versions are history, not additional delivered quantity.
9. **Cumulative rounds sum.** Every revision round counts once; deleting a round requires an audited correction.
10. **Base usage is separate from approved extras.** Do not log the same extra work as both a base usage entry and a change request.
11. **Rounding happens once.** Overage estimates and change request amounts round at the cent using the existing half-up money helper. No intermediate float.
12. **Currency is explicit.** Every amount has a currency and an FX snapshot; mixed currencies are never summed without conversion.
13. **Closed periods are frozen.** Reopening a period is an audited action and recomputes all dependent totals.
14. **Carry is per allowance.** Only the same allowance line can carry forward. `next_opening_carry = min(max(0, included + opening_carry - base_used), rollover_cap)` when rollover is enabled; otherwise zero. Hours never carry into requests, and words never carry into rounds.

**Worked example**

- Included: 40 hours. Base used: 45 hours. Base overage: 5 hours.
- User creates a change request for 5 extra hours, approved at $100/hour = $500.
- `covers_overage_qty` = 5. `unbilled_overage` = 0. `billable_total` = $500.
- The 5 hours are **not** also charged at the automatic overage rate.
- If the user only logs 45 hours and never creates a change request, the summary shows 5 hours unbilled overage and `billable_total` = $0.

---

## 5. System architecture

### 5.1 Topology

```text
Browser
├── https://soloyolotools.com (Cloudflare Pages, static)
│   ├── /calculators/*, /generators/*, /countries/*, /resources/*
│   │     free tools, ads, local-only, indexable
│   ├── /pro/*, /pro/pricing/*, audience landing pages
│   │     static Astro marketing pages, indexable
│   ├── /app/*
│   │     static shell + Preact app, noindex, no ads, no GTM
│   └── /approve/*
│         static public approval shell, noindex, no ads, no GTM
│
└── https://api.soloyolotools.com (Cloudflare Worker, Hono)
    ├── /api/v1/auth/google/*
    ├── /api/v1/workspace, clients, engagements, usage
    ├── /api/v1/change-requests, approval-links, decisions, blockers
    ├── /api/v1/public/approvals
    ├── /api/v1/billing, /api/v1/webhooks/dodo
    ├── /api/v1/exports
    └── Drizzle ORM → Turso (single primary region)
          └── Tigris (private bucket, presigned URLs)
```

### 5.2 Why Pages + separate Worker

- The free site is a mature static Pages deployment with strict headers, redirects, sitemap, and SEO checks. Do not destabilize it.
- Pages gives unlimited static requests for the SEO site.
- A separate Worker isolates API failures from the free tools.
- The cost is CORS, cookie domain, and route-specific CSP, which are manageable.
- A single Worker with static assets is a later consolidation option, not part of the MVP.
- Astro SSR on Workers is not used; the app does not need server-rendered SEO pages.

### 5.3 Frontend architecture

- `/app/` is a static Astro page that mounts a Preact app.
- Use hash routing (`/app/#/...`) to avoid SPA rewrite and 404 complexity on Pages.
- `/approve/` is a separate static shell; token is read from the URL fragment.
- No GTM, ads, consent banner, or marketing chrome in the app/approval shells.
- Reuse design tokens and form components.
- A small fetch wrapper handles credentials, JSON errors, retries, and auth redirects.
- No global state library; Preact hooks plus a small in-memory store.
- No offline mode or service worker at launch.

### 5.4 API architecture

- Hono on a Cloudflare Worker.
- `/api/v1` versioned JSON API.
- Zod validation for every request body and query.
- Consistent error envelope: `{ error: { code, message, requestId, details? } }`.
- Request ID per request; returned in headers and errors.
- Cursor pagination for lists.
- Idempotency keys for creates that can be retried (change requests, approval links, usage entries, versions, revisions).
- Repository layer that requires a `workspaceId` context.
- Public approval endpoints are separate and token-scoped.
- No GraphQL, no tRPC, no server actions.

### 5.5 Data layer: Turso

- `@libsql/client/web` in the Worker.
- `drizzle-orm/libsql`.
- One database, shared schema, `workspace_id` on every tenant table.
- Primary region: `[Assumption]` `aws-eu-west-1` (Ireland) as a UK/EU/India/US-East compromise; revisit after the first 20 workspaces. If the first cohort is India-heavy, move to `aws-ap-south-1` before launch.
- Batch statements for multi-write operations (usage/version/round + period allowance totals, approval decision + change request + audit).
- Migrations generated by `drizzle-kit`, reviewed, and applied by a CI migration job. Never auto-migrate on a request.
- Nightly compressed logical backup to Tigris (`backups/` prefix), 7-day retention. Prefer provider point-in-time backups if included; the dump is a portable fallback.

### 5.6 File storage: Tigris

- Private bucket, no public objects.
- Custom domain `files.soloyolotools.com` for CSP simplicity.
- S3-compatible presigned PUT/GET URLs.
- Upload flow:
  1. API creates a pending attachment row and returns a presigned PUT URL.
  2. Client uploads directly to Tigris.
  3. Client confirms; API HEADs the object, verifies size/type, marks ready.
  4. Orphaned pending uploads are cleaned weekly.
- Limits: 10 MB per file, 50 MB per workspace, 5 attachments per change request. The 50 MB workspace quota keeps the MVP inside Tigris’s free-tier envelope at ~100 workspaces; raise it only after measuring real usage.
- Allowed types: PDF, PNG, JPEG, WebP. No SVG, HTML, executables, or archives.
- Serve downloads with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
- No virus scanning at launch; document this limitation and restrict types. Add scanning before allowing untrusted public file distribution at scale.
- Delete objects on engagement/workspace deletion; weekly orphan cleanup.

### 5.7 Auth: Google-only

- Google OAuth 2.0 / OpenID Connect, server-side authorization-code flow.
- Scopes: `openid email profile`.
- Verify state, nonce, issuer, audience, and ID token signature.
- Store only `google_sub`, email, name, avatar URL; do not retain Google access tokens.
- Opaque session token (256-bit), stored hashed in `sessions`.
- Cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, `Domain=.soloyolotools.com`, `Path=/`.
- Session lifetime: 30 days absolute; rotate on login; revoke on logout.
- CSRF: `Origin` allowlist + double-submit token for sensitive mutations.
- Rate limits on auth start/callback.
- Google-only tradeoff: non-Google users cannot use Pro. Revisit with email OTP after launch if conversion data shows demand.
- No email provider is required at launch.

### 5.8 Billing: Dodo Payments

- Dodo is the merchant of record for international VAT/GST/sales tax.
- Hosted checkout only; no embedded checkout or card fields on our origin. Use a top-level navigation to the Dodo checkout URL, not a form POST, so the existing `form-action 'self'` CSP stays strict.
- Products: Pro Monthly $9, Pro Annual $90.
- Internal 14-day no-card trial is owned by the **user**, not the workspace. Dodo subscription starts at paid conversion.
- Checkout session created server-side; return to `/app/#/billing/success`.
- Webhooks verified with Dodo’s SDK `unwrap` and raw body.
- Idempotency by `webhook-id`.
- Events to handle: `subscription.active`, `subscription.renewed`, `subscription.cancelled`, `subscription.on_hold`, `subscription.expired`, `payment.succeeded`, `payment.failed`, `refund.*`.
- Customer portal URL from Dodo for cancellation/payment method.
- `subscriptions` stores only paid-provider states: `active`, `past_due`, `on_hold`, `canceled`, `expired`. The internal trial is computed from `users.trial_started_at`/`trial_ends_at`, not stored as a Dodo subscription.
- Grace period: 7 days after a failed payment before read-only.
- Never trust a client-side `isPro` flag.

**Entitlement resolution order (server-side)**

1. If a paid subscription is `active` and `current_period_end > now`, entitle `pro`.
2. If `canceled` but `current_period_end > now`, entitle `pro_until_period_end`.
3. If `past_due` and `grace_ends_at > now`, entitle `pro_grace`.
4. If no paid subscription and `trial_ends_at > now`, entitle `trial`.
5. Otherwise, entitle `read_only`.

A paid subscription always wins over a trial. A trial never restarts. `on_hold` and `expired` are read-only after any grace period. The entitlement resolver is a pure function with unit tests; the API returns it in `/me` and `/entitlements`.

**Read-only mode permits:** sign-in, viewing data, exporting data, opening billing/portal, deleting account. **It blocks:** creating/editing clients, engagements, allowances, usage, versions, revisions, change requests, approval links, blockers, and files.

**Workspace ownership**

- One owner per workspace.
- One active workspace per user at launch; unique index on `workspaces.owner_user_id` where `deleted_at IS NULL`.
- `workspace_members` keeps an owner row for future team support.
- Deleting a workspace with an active subscription must either cancel at period end first or schedule cancellation; the UI explains this. No refund is promised outside Dodo’s policy.

### 5.9 Multi-currency totals

- Workspace has a base currency, default USD.
- Each engagement has a currency. Each change request may inherit or override it; the line item records the currency used.
- Allowance quantities are unit-based and currency-free. Only billable amounts carry currency.
- Store amounts in integer minor units in the original currency.
- Store an FX snapshot on each billable record: `fx_rate_to_base`, `fx_as_of_date`, `fx_source`.
- Base amount = round(original amount × rate), calculated at approval/period close and persisted.
- Reports show original currency and base equivalent; never add mixed currencies without conversion.
- FX source: **Frankfurter v2** at `https://api.frankfurter.dev` (MIT source: `https://github.com/lineofflight/frankfurter`). It is free for commercial use, needs no API key, has no monthly quota, and permits caching. It has no SLA.
- Do **not** vendor or clone the Ruby/Docker Frankfurter repo into this Astro/Worker repository. It is a separate service, not a JavaScript dependency. Use its HTTP API.
- Do **not** self-host the Ruby/Docker Frankfurter service at launch. That would require a container host and break the zero-cost architecture. Use the public API; revisit self-hosting only if an SLA becomes a paid requirement.
- Fetch rates in a daily job, not per request. Batch quotes for the workspace base currency, cache in `fx_rates`, and store the rate, `as_of_date`, and `providers_json` (`expand=providers`) for audit.
- Rate direction: `fx_rate_to_base` means **base-currency units per 1 unit of the quote currency**. If Frankfurter returns quote per base, invert with decimal division, not float arithmetic.
- Fallback: last known rate plus a stale flag; a global manual override by currency/date is allowed. Never invent a rate.
- Attribute “Exchange rates: Frankfurter (frankfurter.dev)” in reports/CSV and in the app’s data-source note.
- Frankfurter receives only currency codes and dates from the Worker; no client, workspace or personal data is sent.
- Workspace base currency is immutable at launch after the first transaction; changing it requires a future migration.
- CSV includes original currency, FX rate, base amount, rate date, and provider attribution.
- This is a reporting feature, not an accounting/tax feature. For compliance, query a specific official provider instead of the blended feed.

### 5.10 Notifications

- No email sending at launch.
- Approval links are copied and sent by the freelancer through their own email/WhatsApp.
- In-app pending approvals and overdue blockers are the reminder mechanism.
- Email notifications/reminders are a post-launch Sprint 7 candidate.

### 5.11 Background jobs

Use Cloudflare Cron Triggers for:

- Daily Frankfurter v2 rate refresh for the workspace base currencies and active engagement currencies; cache in `fx_rates` with provider attribution.
- Nightly compressed Turso logical backup to Tigris, 7-day retention.
- Weekly orphaned attachment cleanup.
- Daily expiry sweep: mark approval links `expired`, return undecided `pending` change requests to `draft`, and reconcile trial/subscription states.
- Expiry is also enforced lazily on every approval read/decision.

No Queues, Durable Objects, or Workflows at launch unless a concrete blocker appears.

### 5.12 Environments

| Environment | Frontend | API | Database | Files | Payments |
|---|---|---|---|---|---|
| Local | `astro dev` | `wrangler dev` | local libSQL/Turso dev | Tigris dev bucket | Dodo test mode |
| Staging | Pages preview | `api-staging` Worker | staging Turso DB | staging bucket | Dodo test mode |
| Production | Pages production | `api` Worker | production Turso DB | production bucket | Dodo live |

- Separate Google OAuth clients for local/staging/production.
- Secrets via `wrangler secret put`; never in `PUBLIC_*` or the repo.
- Least-privilege Cloudflare API token for deploys.

### 5.13 Observability

- Structured JSON logs: requestId, route, method, status, duration, workspaceId hash, error code.
- Never log emails, tokens, client names, notes, amounts, or file contents.
- Workers Logs + alert on 5xx rate, auth/webhook failures, and FX refresh failure/stale rates older than 48h.
- Product events stored in `product_events` with no PII.
- Uptime checks for `/api/v1/health` and the app shell.

### 5.14 Tradeoffs recorded

| Tradeoff | Choice | Consequence |
|---|---|---|
| Pages + separate API vs single Worker | Pages + separate API | CORS/cookie/CSP work; lower migration risk. |
| Google-only vs email OTP/password | Google-only | Faster, safer auth; excludes non-Google users. |
| Internal trial vs Dodo card-optional trial | Internal trial | Better activation; trial logic is ours. |
| Multi-currency vs one currency | Multi-currency totals | FX snapshots and reporting complexity. |
| Tigris vs R2 | Tigris | Provider chosen; verify Workers presigning. |
| Turso vs D1 | Turso | Extra vendor/region choice; portability. |
| No email notifications | Copy link only | Lower scope; approval completion may be lower. |
| Two templates vs five apps | Two templates | Broader coverage with one engine. |
| File uploads vs external links | Tigris uploads | Storage security work; better workflow. |
| Single allowance vs multiple allowances | Multiple allowance lines | More schema/UI work, required for words + rounds and hours + requests. |
| Auto-bill overage vs approval-only | Approval-only at launch | No double counting; user must send a change request to bill overage. |
| One workspace vs multiple per user | One active workspace | Simpler trial/subscription/ownership; multi-workspace deferred. |
| Reusable approval link vs one link per send | Regenerable links with history | More tables, but safe revocation and audit. |
| Self-host Frankfurter vs public API | Public API + Turso cache | No extra container; no SLA, mitigated by cache/fallback/manual override. |

---

## 6. Database design

### 6.1 Conventions

- IDs: UUIDv7 or ULID strings, generated server-side.
- All timestamps: UTC ISO strings or integer epoch milliseconds; choose one and be consistent. Use integer epoch milliseconds in SQLite.
- Money: integer minor units (`amount_minor`), plus ISO 4217 currency code.
- Time: integer minutes.
- Counts: integer words, slides, requests, rounds.
- Booleans: integer 0/1 in SQLite.
- Soft delete: `archived_at` for clients/engagements; `deleted_at` for usage, revisions, and attachments; hard delete tenant data on account deletion.
- All tenant tables include `workspace_id`.
- Every foreign key is indexed.
- No floats for money, quantities, or rates. FX rates may be stored as decimal strings.

### 6.2 Tables

#### `users`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | ULID/UUIDv7 |
| `google_sub` | text unique | Google subject; retained as pseudonymous identifier after deletion for trial integrity (see 6.10) |
| `email` | text unique | From Google |
| `name` | text | From Google |
| `avatar_url` | text | Optional |
| `trial_started_at` | integer | Nullable; set once per user, never reset |
| `trial_ends_at` | integer | Nullable; `trial_started_at + 14 days` |
| `created_at` | integer | |
| `last_login_at` | integer | |
| `deleted_at` | integer | Nullable |

#### `sessions`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `user_id` | text FK | |
| `token_hash` | text unique | SHA-256 of cookie token |
| `expires_at` | integer | |
| `created_at` | integer | |
| `last_seen_at` | integer | |
| `revoked_at` | integer | Nullable |
| `ip_hash` | text | Optional, hashed |
| `user_agent` | text | Truncated |

#### `workspaces`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `name` | text | |
| `owner_user_id` | text FK | |
| `base_currency` | text | ISO 4217; default USD |
| `timezone` | text | IANA; default UTC |
| `storage_used_bytes` | integer | Maintained on attachment confirm/delete; reconciled by orphan cleanup |
| `storage_quota_bytes` | integer | Default 52,428,800 (50 MB) |
| `created_at` | integer | |
| `updated_at` | integer | |
| `deleted_at` | integer | Nullable |
| Unique | (`owner_user_id`) where `deleted_at IS NULL` | One active workspace per user at launch |

#### `workspace_members`

| Column | Type | Notes |
|---|---|---|
| `workspace_id` | text FK | |
| `user_id` | text FK | |
| `role` | text | `owner` at launch |
| `created_at` | integer | |
| PK | (`workspace_id`, `user_id`) | |

#### `clients`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `name` | text | Required |
| `company` | text | Optional |
| `email` | text | Optional |
| `notes` | text | Optional |
| `archived_at` | integer | Nullable |
| `created_at` | integer | |
| `updated_at` | integer | |

#### `engagements`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `client_id` | text FK | |
| `name` | text | |
| `template` | text | `retainer` or `fixed_scope` |
| `period_type` | text | `monthly` or `project` |
| `currency` | text | ISO 4217 |
| `start_date` | text | ISO date |
| `end_date` | text | Nullable |
| `fx_rate_to_base` | text | Decimal string; snapshot |
| `fx_as_of_date` | text | ISO date |
| `fx_source` | text | `frankfurter`, `manual` |
| `status` | text | `active`, `paused`, `completed`, `archived` |
| `created_at` | integer | |
| `updated_at` | integer | |
| `archived_at` | integer | Nullable |

An engagement no longer owns a single unit or allowance. Every budget lives in `engagement_allowances`.

#### `engagement_allowances`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `engagement_id` | text FK | |
| `label` | text | e.g. “Included hours”, “Revision rounds” |
| `unit` | text | `minutes`, `words`, `slides`, `requests`, `rounds` |
| `measurement_mode` | text | `additive`, `latest`, `cumulative` |
| `included_qty` | integer | Per period for retainers; total for fixed scope |
| `rate_basis_qty` | integer | e.g. 60 minutes, 1000 words, 1 round |
| `overage_rate_minor` | integer | Rate per `rate_basis_qty` units, in the engagement currency |
| `rollover_enabled` | integer | 0/1; retainers only |
| `rollover_cap_qty` | integer | Max carry |
| `sort_order` | integer | Display order |
| `status` | text | `active`, `archived` |
| `created_at` | integer | |
| `updated_at` | integer | |

Allowed mappings:

- `minutes` → `additive`
- `requests` → `additive`
- `words` → `latest`
- `slides` → `latest`
- `rounds` → `cumulative`

The unique constraint is `(engagement_id, label)` within a workspace. Multiple allowances with different units are allowed.

#### `billing_periods`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `engagement_id` | text FK | |
| `period_start` | text | ISO date |
| `period_end` | text | ISO date |
| `status` | text | `open`, `closed` |
| `closed_at` | integer | Nullable |
| `reopened_at` | integer | Nullable |
| `reopen_count` | integer | Default 0 |
| `created_at` | integer | |
| Unique | (`engagement_id`, `period_start`) | |

Every engagement has at least one period. Monthly retainers generate one per month; fixed-scope projects get one project period.

#### `billing_period_allowances`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `billing_period_id` | text FK | |
| `allowance_id` | text FK | |
| `opening_carry_qty` | integer | From prior period |
| `included_qty` | integer | Snapshot of allowance |
| `base_used_qty` | integer | Additive sum, latest version, or round count |
| `approved_extra_qty` | integer | Sum of approved change request quantities |
| `covered_overage_qty` | integer | Sum of approved overage coverage |
| `unbilled_overage_qty` | integer | `max(0, base_used - included - carry - covered)` |
| `unbilled_overage_amount_minor` | integer | Estimate only: `ceil(unbilled_overage_qty / rate_basis_qty) * overage_rate_minor`; never added to billable total |
| `currency` | text | Engagement currency |
| `fx_rate_to_base` | text | Nullable |
| `fx_as_of_date` | text | Nullable |
| `fx_source` | text | `frankfurter`, `manual` |
| `computed_at` | integer | |
| `created_at` | integer | |
| `updated_at` | integer | |
| Unique | (`billing_period_id`, `allowance_id`) | |

#### `usage_entries`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `engagement_id` | text FK | |
| `billing_period_id` | text FK | Required |
| `allowance_id` | text FK | Required |
| `occurred_on` | text | ISO date |
| `quantity` | integer | Minutes/requests (additive units only) |
| `unit` | text | Must match allowance |
| `note` | text | Optional |
| `source` | text | `manual`, `import` |
| `created_by` | text FK | User |
| `created_at` | integer | |
| `updated_at` | integer | |
| `deleted_at` | integer | Nullable |

Usage entries are **base usage only**. They are never the billing record for extra work. Approved change requests carry extra work.

#### `engagement_versions`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `engagement_id` | text FK | |
| `allowance_id` | text FK | Must be a `latest` allowance |
| `version_no` | integer | Starts at 1 |
| `label` | text | e.g. “Draft 2”, “Deck v3” |
| `quantity` | integer | Word or slide count |
| `unit` | text | `words` or `slides` |
| `count_method` | text | e.g. `intl-segmenter-v1`, `manual` |
| `content_hash` | text | SHA-256, nullable for manual slide counts |
| `note` | text | Optional |
| `source_filename` | text | Optional, sanitized |
| `occurred_on` | text | ISO date |
| `created_by` | text FK | User |
| `created_at` | integer | |
| Unique | (`allowance_id`, `version_no`) | |

Versions are immutable. The latest version is the delivered quantity. Older versions are history, not additional usage. Manual overrides create a new version with a reason in the note and an audit event.

#### `revision_rounds`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `engagement_id` | text FK | |
| `allowance_id` | text FK | Must be a `rounds` allowance |
| `round_no` | integer | Starts at 1 |
| `label` | text | Optional |
| `note` | text | Optional |
| `occurred_on` | text | ISO date |
| `created_by` | text FK | User |
| `created_at` | integer | |
| `deleted_at` | integer | Nullable |
| Unique | (`allowance_id`, `round_no`) | |

Every round counts once. Rounds are cumulative. Extra rounds beyond the included quantity become unbilled overage until an approved change request covers them.

#### `change_requests`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `engagement_id` | text FK | |
| `allowance_id` | text FK | Required |
| `billing_period_id` | text FK | Required |
| `title` | text | |
| `description` | text | |
| `status` | text | `draft`, `pending`, `approved`, `declined`, `completed`, `cancelled` |
| `requested_qty` | integer | |
| `approved_qty` | integer | Nullable |
| `covers_overage_qty` | integer | 0..approved_qty |
| `unit` | text | Must match allowance |
| `rate_minor` | integer | Per `rate_basis_qty` |
| `rate_basis_qty` | integer | |
| `requested_amount_minor` | integer | Calculated |
| `approved_amount_minor` | integer | Nullable; fixed at approval |
| `currency` | text | Engagement or override |
| `fx_rate_to_base` | text | Snapshot at approval |
| `fx_as_of_date` | text | |
| `fx_source` | text | `frankfurter`, `manual` |
| `approved_via_link_id` | text | Nullable |
| `version` | integer | Optimistic concurrency |
| `created_by` | text FK | User |
| `created_at` | integer | |
| `updated_at` | integer | |
| `approved_at` | integer | Nullable |
| `declined_at` | integer | Nullable |
| `completed_at` | integer | Nullable |
| `cancelled_at` | integer | Nullable |

`pending` means an active approval link exists. If the link expires or is revoked before a decision, the change request returns to `draft`; the link history remains.

Approved change requests are immutable. A correction creates a new change request.

#### `approval_links`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `change_request_id` | text FK | |
| `token_hash` | text unique | SHA-256 of the raw token |
| `token_prefix` | text | First 8 chars, for UI only |
| `status` | text | `active`, `revoked`, `expired`, `consumed` |
| `expires_at` | integer | Default 30 days; max 90 |
| `created_by` | text FK | Owner |
| `created_at` | integer | |
| `last_viewed_at` | integer | Nullable |
| `revoked_at` | integer | Nullable |
| `revoked_by` | text FK | Nullable |
| `revoke_reason` | text | Nullable |
| `consumed_at` | integer | Nullable |
| Partial unique | (`change_request_id`) where `status = 'active'` | At most one active link |

Multiple links per change request are allowed over time. Regeneration revokes the previous active link and creates a new one.

#### `approval_decisions`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `change_request_id` | text FK | Unique |
| `approval_link_id` | text FK | |
| `decision` | text | `approved`, `declined` |
| `note` | text | Optional |
| `decided_at` | integer | |
| `client_ip_hash` | text | Optional, hashed |
| `client_user_agent_hash` | text | Optional, hashed |

One immutable decision per change request. To change a declined or approved request, create a new change request.

#### `blockers`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `engagement_id` | text FK | |
| `type` | text | `asset`, `feedback`, `approval`, `access`, `other` |
| `description` | text | |
| `opened_on` | text | ISO date |
| `resolved_on` | text | Nullable |
| `revised_due_date` | text | Nullable |
| `created_at` | integer | |
| `updated_at` | integer | |

#### `attachments`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `engagement_id` | text FK | |
| `change_request_id` | text FK | Nullable |
| `object_key` | text unique | `ws/<id>/<random>` |
| `filename` | text | Sanitized |
| `content_type` | text | Allowlist |
| `size_bytes` | integer | |
| `checksum` | text | SHA-256 |
| `status` | text | `pending`, `ready`, `deleted` |
| `uploaded_by` | text FK | User |
| `created_at` | integer | |
| `ready_at` | integer | Nullable |
| `deleted_at` | integer | Nullable |

#### `subscriptions`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `provider` | text | `dodo` |
| `provider_customer_id` | text | |
| `provider_subscription_id` | text unique | |
| `provider_price_id` | text | Dodo price/product reference |
| `plan` | text | `pro_monthly`, `pro_annual` |
| `billing_interval` | text | `month`, `year` |
| `currency` | text | Settlement/payment currency |
| `status` | text | `active`, `past_due`, `on_hold`, `canceled`, `expired` |
| `current_period_start` | integer | |
| `current_period_end` | integer | |
| `grace_ends_at` | integer | Nullable; failed-payment grace |
| `cancel_at` | integer | Nullable |
| `canceled_at` | integer | Nullable |
| `ended_at` | integer | Nullable |
| `last_webhook_at` | integer | Nullable |
| `created_at` | integer | |
| `updated_at` | integer | |
| Partial unique | (`workspace_id`) where `status IN ('active','past_due','on_hold')` | One live subscription per workspace |

The internal trial is **not** a subscription row. It lives on `users.trial_started_at`/`trial_ends_at`.

#### `webhook_events`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `provider` | text | `dodo` |
| `event_id` | text unique | Webhook ID |
| `event_type` | text | |
| `payload_json` | text | Redacted if needed |
| `signature_verified` | integer | 0/1 |
| `attempts` | integer | Default 1 |
| `received_at` | integer | |
| `processed_at` | integer | Nullable |
| `last_error` | text | Nullable |

#### `audit_events`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text FK | |
| `actor_user_id` | text | Nullable for client/system actions |
| `actor_type` | text | `owner`, `client`, `system` |
| `action` | text | e.g. `approval_link.revoked`, `change_request.approved` |
| `entity_type` | text | |
| `entity_id` | text | |
| `metadata_json` | text | Redacted metadata; never a token |
| `ip_hash` | text | Optional, hashed |
| `created_at` | integer | |

#### `fx_rates`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `base_currency` | text | Workspace base, e.g. USD |
| `quote_currency` | text | Engagement/CR currency, e.g. EUR |
| `rate` | text | Decimal string: base units per 1 quote unit |
| `as_of_date` | text | ISO date from Frankfurter |
| `source` | text | `frankfurter`, `manual` |
| `providers_json` | text | `expand=providers` attribution; null for manual |
| `fetched_at` | integer | When the Worker cached it |
| `created_at` | integer | |
| Unique | (`base_currency`, `quote_currency`, `as_of_date`, `source`) | Manual source wins over Frankfurter for the same day |

#### `product_events`

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `workspace_id` | text | Nullable |
| `user_id` | text | Nullable |
| `name` | text | |
| `props_json` | text | No PII |
| `created_at` | integer | |

### 6.3 Relationships

```text
users 1─n sessions
users 1─1 active workspace (owner) at launch
workspaces 1─n workspace_members
workspaces 1─n clients
clients 1─n engagements
engagements 1─n engagement_allowances
engagements 1─n billing_periods
billing_periods 1─n billing_period_allowances
engagement_allowances 1─n billing_period_allowances
engagement_allowances 1─n usage_entries
engagement_allowances 1─n engagement_versions
engagement_allowances 1─n revision_rounds
engagements 1─n change_requests
change_requests 1─n approval_links
change_requests 1─1 approval_decisions
engagements 1─n blockers
engagements 1─n attachments
workspaces 1─n subscriptions
workspaces 1─n audit_events
```

### 6.4 Indexes

- `workspaces(owner_user_id)` partial unique where `deleted_at IS NULL`
- `clients(workspace_id, archived_at)`
- `engagements(workspace_id, client_id, status)`
- `engagement_allowances(engagement_id, status, sort_order)`
- `engagement_allowances(engagement_id, label)` unique
- `billing_periods(engagement_id, period_start)` unique
- `billing_period_allowances(billing_period_id, allowance_id)` unique
- `usage_entries(workspace_id, engagement_id, allowance_id, occurred_on)`
- `usage_entries(workspace_id, billing_period_id)`
- `engagement_versions(allowance_id, version_no)` unique
- `revision_rounds(allowance_id, round_no)` unique
- `change_requests(workspace_id, engagement_id, status)`
- `change_requests(workspace_id, billing_period_id, allowance_id)`
- `approval_links(token_hash)` unique
- `approval_links(change_request_id)` partial unique where `status = 'active'`
- `approval_links(expires_at, status)`
- `approval_decisions(change_request_id)` unique
- `blockers(workspace_id, engagement_id, resolved_on)`
- `attachments(workspace_id, engagement_id, status)`
- `subscriptions(workspace_id)` partial unique where `status IN ('active','past_due','on_hold')`
- `webhook_events(event_id)` unique
- `product_events(name, created_at)`

### 6.5 Invariants

**Counting**

- A usage entry’s `unit` and `allowance_id` match an allowance on the same engagement (the allowance may be archived after the period closes).
- A change request’s `unit` and `allowance_id` match an allowance on the same engagement.
- `minutes` and `requests` are additive; `words` and `slides` are latest-wins; `rounds` are cumulative.
- A latest-wins allowance uses the latest `engagement_versions` row; versions are never summed.
- A cumulative allowance counts every non-deleted `revision_rounds` row once.
- A base usage entry is never the billing record for extra work.
- Automatic overage is an estimate; it is never added to `billable_total`.
- Approved change requests are the only billable extra source at launch.
- `covers_overage_qty <= approved_qty`.
- Coverage is capped at the current overage when computing `unbilled_overage`; excess coverage is flagged, not rejected.
- A change request cannot cover overage from another engagement, allowance, or period.
- Declined and cancelled change requests never contribute quantity or amount.
- Approved change requests are immutable; corrections create a new change request.
- One unit is covered by base allowance, an approved change request, or unbilled overage — never two at once.

**Periods and amounts**

- A closed billing period cannot accept new usage, versions, rounds, or change requests without an audited reopen. Existing pending change requests may still be decided; the approved amount is recorded against that period.
- Allowance terms are editable only while the period is open and has no usage/versions/rounds. After that, a change requires an audited reopen or a new allowance line.
- Overage quantities are never negative.
- Base-currency amounts are derived from a persisted FX snapshot.
- Money uses integer minor units; no floats.
- Latest-wins quantity is the latest version’s count, not the sum of all versions.
- Revision rounds are counted once and can be deleted only with an audit trail.

**Approval lifecycle**

- At most one active approval link per change request.
- A raw approval token is shown once and never stored.
- Expired/revoked links cannot decide.
- A decision is immutable; changing it requires a new change request.
- Every link creation, regeneration, revocation, expiry, view, and decision writes an audit event.
- `pending` means an active link exists; if the link dies without a decision, the change request returns to `draft`.

**Tenancy and lifecycle**

- Deleting a workspace deletes all tenant rows and files.
- Public approval lookup never accepts a workspace ID from the client.
- One active workspace per user at launch.
- Exactly one `owner` member row per workspace.
- One trial per user; deleting a workspace never restarts the trial.
- A paid subscription always outranks a trial in entitlement resolution.

### 6.6 Migrations

- `drizzle-kit generate` produces SQL.
- Review every migration in a PR.
- Apply through a CI migration job with `TURSO_MIGRATION_*` secrets.
- Keep a `__migrations` journal table.
- Never run migrations automatically from a request handler.
- Take a backup before production migration.

### 6.7 Multi-currency rules

- Workspace base currency is set at onboarding and immutable at launch after the first transaction.
- Each engagement has a currency; each change request inherits or overrides.
- FX rate is captured when a change request is approved or a period is closed.
- `fx_rate_to_base` is base units per 1 quote unit. Frankfurter’s `base`/`quotes` direction must be normalized before storing; never store the inverse by accident.
- Frankfurter v2 is queried from the daily job, not per request. Store `as_of_date`, `rate`, `providers_json`, and `fetched_at`.
- Reports show both original and base; CSV includes `currency`, `amount_minor`, `fx_rate`, `base_amount_minor`, `fx_as_of_date`, `fx_source`.
- If FX is stale, show a warning; do not silently use an invented rate.
- Manual override is a global `manual` rate for a currency/date and wins over Frankfurter for that day.
- `providers_json` is for internal audit/attribution; do not republish provider-specific datasets as a standalone rate feed.

### 6.8 Tenant isolation

- Every repository function receives `workspaceId` from the authenticated session.
- No route accepts `workspace_id` in the body.
- Public approval queries scope by token hash only.
- Cross-tenant tests enumerate every endpoint and attempt to read/update another workspace’s IDs.
- A failed tenant check returns 404, not 403, to avoid existence leaks.

### 6.9 Approval-link lifecycle

**States**

```text
created (active) ── viewed ──> active
      │                         │
      ├── revoke ──> revoked    ├── approve ──> consumed + decision approved
      ├── expiry ──> expired    └── decline ──> consumed + decision declined
      └── regenerate ──> revoked (old) + new active link
```

**Rules**

- Raw token: 256-bit random, base64url, shown once.
- Stored value: SHA-256 hash only.
- Default expiry: 30 days. Maximum: 90 days.
- Regeneration: revoke the current active link, create a new one, return the new raw token once. Old link immediately returns 410.
- Revocation applies only to an `active` link. If no decision exists, the change request returns to `draft`. If a decision exists, the link is already `consumed`; revocation returns 409 and the decision remains immutable.
- Expiry: a cron marks links `expired`; every read also checks `expires_at` lazily. Expired link returns 410 with a generic message and no change request data.
- Decision: only an `active`, non-expired link can decide. Same decision retried returns 200; conflicting decision returns 409. Approval freezes `covers_overage_qty`; if later corrections leave excess coverage, flag it for review rather than rejecting the decision.
- After a decision, the link becomes `consumed`; any other active link for the same change request is revoked (there should be only one).
- `pending` change requests with no active link are shown as “link inactive” and can be edited or regenerated.
- Audit events (in `audit_events`):
  - `approval_link.created`
  - `approval_link.regenerated`
  - `approval_link.viewed` (rate-limited; no token)
  - `approval_link.revoked`
  - `approval_link.expired`
  - `change_request.approved`
  - `change_request.declined`
- Never log the raw token, token hash, or full approval URL.

**Change-request status machine**

| Event | From | To |
|---|---|---|
| Create | — | `draft` |
| Create/regenerate active link | `draft` | `pending` |
| Revoke/expire link with no decision | `pending` | `draft` |
| Client approves | `pending` | `approved` |
| Client declines | `pending` | `declined` |
| Owner marks delivered | `approved` | `completed` |
| Owner cancels | `draft`, `pending` | `cancelled` |

Approved/declined/completed/cancelled states are terminal for that change request. A new change request is required for a correction.

### 6.10 Trial and entitlement resolution

**Ownership**

- `users` own the trial.
- `workspaces` own the paid subscription.
- One active workspace per user at launch.
- `workspace_members` keeps an owner row; team roles are post-launch.

**Trial**

- `trial_started_at` is set once when the first workspace is created.
- `trial_ends_at = trial_started_at + 14 days`.
- Deleting a workspace does not reset either field.
- A user with an active paid subscription does not consume/restart a trial.

**Entitlement matrix**

| Condition | Entitlement | Can write? | Can export? |
|---|---|---|---|
| Active paid subscription, period not ended | `pro` | Yes | Yes |
| Cancelled, period not ended | `pro_until_period_end` | Yes | Yes |
| Past due, within grace | `pro_grace` | Yes | Yes |
| No paid subscription, trial active | `trial` | Yes | Yes |
| Trial expired, no paid subscription | `read_only` | No | Yes |
| On hold / expired subscription | `read_only` | No | Yes |
| No workspace | `onboarding` | Workspace creation only | No |

**Read-only permissions**

Allowed: sign in, view, export, open billing/portal, delete account.
Blocked: create/edit/delete clients, engagements, allowances, periods, usage, versions, revisions, change requests, approval links, blockers, files.

**Subscription deletion**

Deleting a workspace with a live subscription must cancel at period end or require the user to cancel in the Dodo portal first. Never silently leave a recurring charge attached to deleted data.

**Account deletion and trial integrity**

Account deletion scrubs email, name, avatar, workspace data, approvals, and files. It may retain the opaque Google subject identifier (or a keyed hash of it) and minimal billing references solely to prevent trial reset, fraud, and to meet legal/accounting obligations. This retention must be disclosed in the privacy policy; it is not used for marketing or profiling.

---

## 7. API design

### 7.1 Conventions

- Base: `https://api.soloyolotools.com/api/v1`.
- JSON only.
- Auth: session cookie.
- Errors: `{ error: { code, message, requestId, details? } }`.
- Dates: ISO 8601 dates; timestamps: ISO 8601 UTC.
- Money: integer minor units + currency.
- Lists: `?limit=50&cursor=...`; max 100.
- Mutations: `Idempotency-Key` header where retries are possible.
- No PII in URLs.

### 7.2 Auth

| Method | Path | Purpose |
|---|---|---|
| GET | `/auth/google/start` | Start OAuth; set state/nonce. |
| GET | `/auth/google/callback` | Exchange code; create session; redirect to app. |
| POST | `/auth/logout` | Revoke session. |
| GET | `/me` | Current user + workspace + entitlement. |
| DELETE | `/me` | Request account deletion with confirmation. |

### 7.3 Workspace

| Method | Path | Purpose |
|---|---|---|
| GET | `/workspace` | Workspace settings. |
| PATCH | `/workspace` | Name, timezone; base currency only before first transaction. |
| GET | `/entitlements` | Trial/paid/read-only state. |
| GET | `/fx/rates?base=USD&quotes=EUR,GBP` | Cached Frankfurter rates + as-of date + provider attribution. No live external call per request. |

### 7.4 Clients

| Method | Path | Purpose |
|---|---|---|
| GET | `/clients` | List active/archived. |
| POST | `/clients` | Create. |
| GET | `/clients/:id` | Detail + engagements. |
| PATCH | `/clients/:id` | Update/archive. |
| DELETE | `/clients/:id` | Archive; hard delete only if no engagements. |

### 7.5 Engagements

| Method | Path | Purpose |
|---|---|---|
| GET | `/engagements` | List with summary. |
| POST | `/engagements` | Create from template. |
| GET | `/engagements/:id` | Detail with allowances and periods. |
| PATCH | `/engagements/:id` | Update terms (not allowance history). |
| DELETE | `/engagements/:id` | Archive. |
| GET | `/engagements/:id/summary` | Per-allowance and total summary. |
| POST | `/engagements/:id/periods` | Open a period. |
| POST | `/engagements/:id/periods/:periodId/close` | Close and lock. |
| POST | `/engagements/:id/periods/:periodId/reopen` | Audited reopen. |

### 7.6 Allowances

| Method | Path | Purpose |
|---|---|---|
| GET | `/engagements/:id/allowances` | List allowance lines. |
| POST | `/engagements/:id/allowances` | Add an allowance line. |
| PATCH | `/allowances/:id` | Update an allowance (only before usage in the period). |
| DELETE | `/allowances/:id` | Archive; blocked if usage exists. |

### 7.7 Usage

| Method | Path | Purpose |
|---|---|---|
| GET | `/engagements/:id/usage` | List base usage. |
| POST | `/engagements/:id/usage` | Log base usage against an allowance. |
| PATCH | `/usage/:id` | Edit (only open period). |
| DELETE | `/usage/:id` | Soft-delete with audit (only open period). |

### 7.8 Versions and revisions

| Method | Path | Purpose |
|---|---|---|
| GET | `/engagements/:id/versions` | List draft/deck versions. |
| POST | `/engagements/:id/versions` | Save a latest-wins version. |
| DELETE | `/versions/:id` | Soft-delete/audit; latest recomputes. |
| GET | `/engagements/:id/revisions` | List revision rounds. |
| POST | `/engagements/:id/revisions` | Log a revision round. |
| DELETE | `/revisions/:id` | Soft-delete with audit. |

### 7.9 Change requests

| Method | Path | Purpose |
|---|---|---|
| GET | `/engagements/:id/change-requests` | List. |
| POST | `/engagements/:id/change-requests` | Create draft against an allowance. |
| GET | `/change-requests/:id` | Detail + link/decision history. |
| PATCH | `/change-requests/:id` | Edit only while `draft`. |
| POST | `/change-requests/:id/approval-links` | Create or regenerate an approval link; return raw token once. |
| GET | `/change-requests/:id/approval-links` | Link history without tokens. |
| POST | `/approval-links/:id/revoke` | Revoke an active link. |
| POST | `/change-requests/:id/complete` | Mark approved work delivered. |
| POST | `/change-requests/:id/cancel` | Cancel a draft/pending request. |

### 7.10 Public approvals

Token is sent in the `Authorization: Bearer <token>` header, never in the URL.

| Method | Path | Purpose |
|---|---|---|
| GET | `/public/approvals` | Minimal change request payload + link status. |
| POST | `/public/approvals/decision` | Approve/decline with note. |

Response includes only: client display name, engagement name, change request title/description, quantity, unit, amount/currency, expires_at, link status, decision status. No workspace ID, no other clients, no internal notes, no token.

If the link is expired or revoked without a decision, return `410` with a generic “This link is no longer active” and no change request data. A consumed link with a decision may return the read-only decision summary.

### 7.11 Blockers

| Method | Path | Purpose |
|---|---|---|
| GET | `/engagements/:id/blockers` | List. |
| POST | `/engagements/:id/blockers` | Open blocker. |
| PATCH | `/blockers/:id` | Resolve/update revised due date. |
| DELETE | `/blockers/:id` | Delete. |

### 7.12 Files

| Method | Path | Purpose |
|---|---|---|
| POST | `/engagements/:id/attachments` | Create pending row + presigned PUT. |
| POST | `/attachments/:id/confirm` | Verify object and mark ready. |
| GET | `/attachments/:id/download` | Presigned GET, workspace-scoped. |
| DELETE | `/attachments/:id` | Delete object + row. |

### 7.13 Billing

| Method | Path | Purpose |
|---|---|---|
| POST | `/billing/checkout` | Create Dodo checkout session; return URL. |
| POST | `/billing/portal` | Create customer portal session; return URL. |
| POST | `/webhooks/dodo` | Verify signature; process idempotently. |

### 7.14 Exports

| Method | Path | Purpose |
|---|---|---|
| GET | `/engagements/:id/export.csv` | Allowances, usage, versions, revisions, changes, summary. |
| GET | `/reports/print` | Print-friendly summary data. |

### 7.15 Events

| Method | Path | Purpose |
|---|---|---|
| POST | `/events` | Optional client event; server validates allowlist and strips PII. |

### 7.16 Errors

- `400` validation.
- `401` no/expired session.
- `403` entitlement/role.
- `404` not found or cross-tenant.
- `409` conflict/closed period/duplicate.
- `429` rate limit.
- `500` unexpected; log requestId, no internals to client.

### 7.17 Rate limits

- Auth start/callback: 10/min/IP.
- Public approval read: 60/min/IP; decision: 10/min/IP.
- Authenticated API: 120/min/user.
- Webhook: provider retry-safe; no aggressive limit.
- Cloudflare WAF rules for auth/public endpoints; DB counters for token attempts.

### 7.18 Idempotency

- `POST /engagements/:id/usage` accepts `Idempotency-Key`.
- `POST /engagements/:id/versions` accepts `Idempotency-Key`.
- `POST /engagements/:id/revisions` accepts `Idempotency-Key`.
- `POST /change-requests/:id/approval-links` is idempotent per change request only while an active link exists; explicit `rotate: true` regenerates.
- Approval decision is idempotent: same decision returns 200; conflicting decision returns 409.
- Dodo webhooks are idempotent by `webhook-id`.

---

## 8. Security and privacy

### 8.1 Threat model

Primary threats:

- Cross-tenant data access via ID guessing.
- Approval token leakage or replay.
- Session theft/CSRF.
- XSS via client names, notes, or file names.
- Malicious file upload.
- Webhook forgery/replay.
- Trial abuse.
- PII in logs.
- Payment/entitlement bypass.
- Free-site SEO/trust damage.

### 8.2 Auth and session

- Google OAuth state + nonce + PKCE.
- Verify ID token issuer, audience, signature, expiry.
- Hash session tokens at rest.
- Rotate session on login; revoke on logout.
- Origin allowlist on mutations.
- CSRF double-submit token for billing and deletion.
- Rate limit auth endpoints.
- No passwords, no password reset, no email provider at launch.
- One active workspace per user; ownership is unique and checked server-side.
- Trial is user-level and immutable; workspace deletion never resets it.

### 8.3 Tenant isolation

- `workspace_id` from session only.
- Repository layer enforces scope.
- Cross-tenant IDOR tests for every route.
- Public DTOs exclude internal IDs and other clients.
- 404 for cross-tenant access.
- Audit every approval decision and billing change.

### 8.4 Public links

- 256-bit random token; base64url.
- Store only SHA-256 hash; show token once.
- Default expiry 30 days; maximum 90 days.
- Token in URL fragment on `/approve/`; never in query string.
- API receives token via Authorization header.
- No token in logs, analytics, or Referer.
- Approval page `noindex`, no ads, no GTM.
- One change request per link at launch.
- Multiple links per change request over time; at most one `active` link.
- Regeneration revokes the old link before creating a new one.
- Expired/revoked links return 410 with no change request data.
- A decision is immutable; changing it requires a new change request.
- Every lifecycle action writes an audit event.
- Rate limit and lock after repeated invalid attempts.

### 8.5 Files

- Private Tigris bucket.
- Presigned PUT/GET only; short expiry.
- Content-type and size allowlist.
- No SVG/HTML/executables/archives.
- Random object keys; workspace prefix.
- Download as attachment; nosniff.
- Per-workspace quota: 50 MB, enforced transactionally.
- Weekly orphan cleanup.
- No virus scanning at launch; document the limitation.
- Delete on workspace deletion.

### 8.6 Payments

- Dodo hosted checkout; no card data on our origin.
- Verify webhook signature with raw body.
- Idempotency by webhook ID.
- Never trust client-supplied plan/price.
- Server-side entitlement checks on every paid feature.
- Entitlement resolution is a pure, tested function; paid subscription always outranks trial.
- One trial per user, set once, never reset by workspace deletion.
- One active workspace per user at launch; ownership is unique.
- Grace period and read-only mode enforced server-side.
- Billing portal links are short-lived.
- Deleting a workspace with a live subscription requires cancellation or schedules cancellation at period end.

### 8.7 Data protection

- Data minimization: collect Google profile, workspace/client/project data, files, billing references.
- Do not collect client email unless the user explicitly adds it. Approval links do not require it.
- Do not store manuscript text or native deck files by default; store counts, version metadata, and content hashes only. A user may explicitly attach a proof PDF/image to a change request.
- Store no approval tokens or token hashes in logs/analytics.
- Encrypt in transit (TLS) and at rest (provider).
- No PII in logs.
- Export and deletion workflows.
- Retention: active until deletion; deleted within 30 days; backups 7 days; billing records per Dodo/legal requirements.
- Account deletion may retain a pseudonymous Google subject/hash and minimal billing references solely for trial-abuse prevention, fraud, and legal compliance; disclose this.
- Frankfurter receives only currency codes and dates; do not send workspace, client, amount or personal data.
- Free-tool privacy is unchanged: browser-local, no account, no upload.
- Pro privacy is separate: Google profile, workspace data, files, billing references.

### 8.8 Legal pages

Update before launch:

- Privacy policy: split free tools vs Pro; state clearly that free tools remain browser-local and account-free, while Pro is opt-in and server-backed. List Google, Cloudflare, Turso, Tigris, Dodo as subprocessors; cookies/session; data rights; international transfers.
- Terms: subscription, trial, auto-renewal, cancellation, refunds, acceptable use, data ownership, processor role, client data, limitation of liability.
- DPA: available for Pro users; SoloYolo as processor, user as controller for client data.
- Security page: replace the sitewide “no accounts/database” claim with a precise free-vs-Pro description.
- Cookie policy: session cookie essential; GTM only on free/marketing pages with consent; no GTM in app.
- Refund/cancellation policy: 14-day trial, cancel anytime, access until period end; Dodo as MoR.
- FX disclosure: rates are reference/mid rates from Frankfurter (frankfurter.dev), cached daily, not live trading quotes or tax/accounting advice.
- India DPDP, GDPR/UK GDPR readiness; legal review required.

### 8.9 Logging

- Redact tokens, cookies, emails, names, notes, amounts, file names.
- Log request ID, route, status, duration, error code, workspace hash.
- Retain logs 30 days.
- Alert on 5xx, auth failures, webhook failures, rate-limit spikes.

### 8.10 Backups and deletion

- Nightly logical export to Tigris.
- Test restore before launch.
- Account deletion: confirm, export offer, delete tenant rows/files, retain minimal billing records.
- Backup retention 7 days.
- Document restore and deletion runbooks.

---

## 9. Frontend and UX

### 9.1 Routes

**Marketing (indexable)**

- `/pro/`
- `/pro/pricing/`
- `/pro/retainers/`
- `/pro/scope-creep/`
- Optional later: `/pro/writers/`, `/pro/designers/`, `/pro/social-media/`, `/pro/presentations/`.

**App (noindex, no ads, no GTM)**

- `/app/#/` — dashboard.
- `/app/#/onboarding` — workspace setup, base currency, import local data.
- `/app/#/clients` — client list.
- `/app/#/clients/:id` — client detail.
- `/app/#/engagements/:id` — ledger.
- `/app/#/engagements/:id/settings` — terms.
- `/app/#/billing` — trial/subscription.
- `/app/#/settings` — account, export, delete.

**Public approval (noindex, no ads, no GTM)**

- `/approve/#<token>` — single change request.

### 9.2 Layout

- App shell: top bar with workspace name, user menu, “New” action; left nav on desktop; bottom nav on mobile.
- No marketing header/footer, no consent banner, no ads, no GTM.
- Use existing design tokens, fonts, radii, colors, light/dark theme.
- Print styles for the client summary only.

### 9.3 Screens

**Dashboard**

- Trial/paid status.
- Active engagements with utilization.
- Pending approvals.
- Current blockers.
- “Add usage” and “New change request” actions.
- Empty state for a new workspace.

**Client detail**

- Contact info, notes.
- Engagements.
- Archived state.

**Engagement ledger**

- Header: client, template, currency, status.
- Period selector (retainer) or project total.
- One card per allowance line: included, carry, base used, remaining, unbilled overage, approved extras.
- Allowance line editor (add/remove lines; units and measurement modes).
- Usage table filtered by allowance.
- Version timeline for latest-wins allowances (writer drafts, deck versions).
- Revision-round list for rounds allowances.
- Change requests table with status, approved amount, overage coverage.
- Blockers with revised due date.
- Summary and export.

**Change request**

- Allowance line, title, description, quantity, unit, rate, requested amount.
- Covers-overage quantity (prefilled from current unbilled overage).
- Save draft, create/regenerate approval link, copy link, revoke.
- Link history: created, viewed, revoked, expired, consumed.
- Decision history (immutable).
- Status timeline.
- Attachments.

**Approval page**

- Client/engagement name.
- Request title/description.
- Allowance label, quantity, unit, amount, currency.
- Approve / Decline.
- Optional note.
- Expiry notice.
- Link status (active/expired/revoked/decided).
- No login, no other data.

**Billing**

- Trial days remaining (user-level).
- Current plan/status.
- Entitlement state (`pro`, `pro_grace`, `pro_until_period_end`, `trial`, `read_only`).
- Upgrade monthly/annual.
- Manage/cancel via Dodo portal.
- Read-only warning when expired.
- Workspace deletion warning when a live subscription exists.

### 9.4 Components

New app components:

- `AppShell`, `AppNav`, `MobileNav`.
- `StatCard`, `AllowanceCard`, `UtilizationBar`, `Money`.
- `ClientPicker`, `EngagementForm`, `AllowanceEditor`, `UsageForm`.
- `VersionTimeline`, `RevisionRoundList`.
- `ChangeRequestForm`, `OverageCoveragePicker`, `ApprovalStatus`, `ApprovalLinkHistory`.
- `BlockerList`.
- `AttachmentUploader`.
- `ExportButton`, `PrintReport`.
- `TrialBanner`, `Paywall`, `EntitlementBadge`.
- `EmptyState`, `ConfirmDialog`.

Reuse:

- `NumberField`, `TextField`, `SelectField`, `CurrencySelect`.
- Formatting helpers.
- Design tokens and button/card classes.
- `SEO` only for marketing pages.

### 9.5 Mobile

- Mobile-first layouts.
- Bottom nav: Dashboard, Clients, New, Billing, Settings.
- Approval page is the highest-priority mobile screen.
- Large tap targets, no hover-only actions.
- Tables become cards on narrow screens.
- Test at 320, 375, 390, 768 px.

### 9.6 Accessibility

- One `h1` per screen.
- Labels for every input; errors announced.
- Keyboard navigation and focus traps for dialogs.
- Color contrast in light/dark.
- No color-only status.
- axe-clean on app and approval pages.
- Screen-reader test for approval flow.

### 9.7 Free-site integration

- Add “Pro” to header/footer nav.
- Add a secondary hero CTA on the home page; keep the free tool primary.
- Add contextual CTAs:
  - Retainer calculator → “Track this retainer.”
  - Project profit calculator → “Protect this margin.”
  - Invoice generator → “Save the scope behind this invoice.”
- Add one free scope/revision calculator later as a lead magnet.
- Do not use modals, countdowns, fake scarcity, or email gates.
- Do not put ads inside the app.
- Keep free pages ad-supported for everyone at launch.
- Do not change free-tool code paths, formulas, URLs, or local-only storage behavior.
- Add only the approved Pro nav/CTA components; keep the free tool primary.

### 9.8 SEO

- Pro marketing pages: unique title, description, canonical, JSON-LD `SoftwareApplication`/`Offer`.
- `/app/*` and `/approve/*`: `noindex`, `X-Robots-Tag: noindex`, excluded from sitemap.
- Do not add app URLs to the sitemap index.
- Keep existing 39 free routes canonical.
- Update production checks:
  - Free/marketing pages: exactly one GTM tag, no noindex.
  - App/approval pages: no GTM, noindex expected.
- Update route audits and E2E counts deliberately.

---

## 10. Module specifications

### 10.1 Writer Scope Meter

**Status:** Launch as fixed-scope preset.

**User:** freelance writer, copywriter, editor.

**Job:** prove contracted vs delivered words, limit revision rounds, and bill approved extra words/revisions without double counting.

**Data**

- Allowance line 1: `words`, `latest`, included words, rate per 1,000 words.
- Allowance line 2: `rounds`, `cumulative`, included rounds, rate per round.
- Draft versions: `engagement_versions` with version number, word count, count method, content hash, note, timestamp.
- Revision rounds: `revision_rounds` with round number, note, timestamp.
- Change requests: one per extra words/rounds, with `covers_overage_qty`.

**Workflow**

1. Create a fixed-scope engagement with two allowance lines: words + rounds.
2. Paste a draft into the local word counter. Text stays in the browser; only count, hash, and optional filename are sent.
3. Save a new version. The latest version replaces the previous delivered word count.
4. Log each revision round.
5. The summary shows unbilled word/round overage.
6. Create a change request for the overage or for new work.
7. Create/regenerate an approval link.
8. On approval, the change request amount is billable; the covered overage is no longer “unbilled.”
9. Export CSV/print.

**Calculation**

- `delivered_words = latest version quantity` (never the sum of versions).
- `words_overage = max(0, delivered_words - included_words - carry)`.
- `unbilled_word_overage = max(0, words_overage - covers_overage_qty(words))`.
- `rounds_used = count of non-deleted revision rounds`.
- `rounds_overage = max(0, rounds_used - rounds_allowance_included - carry)`.
- `unbilled_round_overage = max(0, rounds_overage - covers_overage_qty(rounds))`.
- `billable_total = sum(approved change request amounts)`. Unbilled overage is **never** added automatically.
- Creating a change request prefilled from overage sets `covers_overage_qty` so the same units are not charged again.

**UI**

- Word counter panel with paste box, count rule, save version.
- Draft timeline with counts/hashes; latest is visually current.
- Revision round list.
- Separate word and round cards.
- Change request form prefilled from unbilled overage.
- Approval-link history.
- Summary and CSV.

**Acceptance**

- Count method is documented and reproducible.
- Manual override creates a new version with a reason and audit event.
- Manuscripts are not uploaded by default.
- A content hash is stored with each version.
- Latest version replaces, not adds to, the delivered count.
- Rounds are counted once.
- No double charge between overage and approved change requests.
- CSV includes counts, rounds, approved extras, unbilled overage.

**Later:** Google Docs/Word integration, tracked changes, section counts, feedback items.

### 10.2 Website Change Budget

**Status:** Launch as retainer preset.

**User:** WordPress/Webflow developer, small agency.

**Job:** manage monthly maintenance allowances, client change requests, and approved additional charges.

**Data**

- Allowance line 1: `minutes`, `additive`, monthly included minutes, rate per 60 minutes, optional rollover.
- Allowance line 2 (optional): `requests`, `additive`, monthly included requests, rate per request, optional rollover.
- Usage: minutes and request counts logged against the matching allowance.
- Change requests: against minutes or requests, with overage coverage.

**Workflow**

1. Create a monthly retainer with included hours and/or requests.
2. Log each request and the actual time delivered.
3. The summary shows per-allowance overage.
4. Create a change request for the overage or extra work.
5. Create/regenerate an approval link.
6. On approval, the amount is billable; covered overage is no longer unbilled.
7. Close the month.
8. Export CSV/print.

**Calculation**

- Per allowance: `available = included + opening_carry`.
- `base_overage = max(0, base_used - available)`.
- `unbilled_overage = max(0, base_overage - sum(covers_overage_qty for approved change requests))`.
- `billable_total = sum(approved change request amounts)`.
- `carry = min(max(0, available - base_used), rollover_cap)` if enabled, per allowance.
- Automatic overage is an estimate only; it is not billed until an approved change request covers it.

**UI**

- Month view.
- Separate hour and request cards.
- Request queue with statuses.
- Quick add 15/30/60 minutes and 1 request.
- Utilization bars.
- Close-month confirmation.
- Approval-link history.

**Acceptance**

- Closed periods are locked.
- Carryover cap enforced per allowance.
- Overage rounds up in whole billing units for the estimate.
- Approved change requests are the only billable extras.
- No unit is charged twice.
- Audit trail for edits.
- CSV and print summary.

**Later:** screenshot attachments, client request form, website URL, recurring templates, automatic overage billing mode.

### 10.3 Retainer Delivery Ledger

**Status:** Launch as retainer preset.

**User:** social media manager, consultant, small agency.

**Job:** track monthly deliverables/hours, consumed vs included, retainer balance, and approved additional work.

**Data**

- Allowance line 1: `minutes`, `additive`, monthly included minutes, rate per 60 minutes, optional rollover.
- Allowance line 2: `requests` or `rounds`, with its own included quantity and rate.
- Usage entries with deliverable type/note.
- Change requests for extra deliverables, with overage coverage.

**Workflow**

1. Set retainer terms with one or more allowance lines.
2. Log delivered hours/deliverables.
3. View utilization and remaining per allowance.
4. Create a change request for overage/extra work.
5. Approve via link.
6. Close month.
7. Carry unused allowance per policy or leave overage unbilled.
8. Export summary.

**Calculation**

- Per allowance: `utilization = base_used / (included + opening_carry) * 100`.
- `remaining = max(0, available - base_used)`.
- `base_overage = max(0, base_used - available)`.
- `unbilled_overage = max(0, base_overage - approved coverage)`.
- `billable_total = sum(approved change request amounts)`.
- No combined total across different units. Hours and requests are reported separately.
- No negative usage; no double counting.

**UI**

- Month dashboard.
- Deliverable checklist.
- Per-allowance utilization cards.
- Close-period flow.
- Approval-link history.
- Export/print.

**Acceptance**

- Monthly periods generate correctly.
- Carryover is capped and visible per allowance.
- “Included” vs “approved extra” vs “unbilled overage” is unambiguous.
- No time tracker required.
- CSV/print output is client-safe.
- No double charge between overage and approved change requests.

**Later:** recurring deliverable templates, client-facing summary link, email reminders.

### 10.4 Client Delay Ledger

**Status:** Cross-cutting feature, not a separate module.

**User:** designer, developer, writer, deck designer.

**Job:** record what is waiting on the client, how long, and the revised deadline; use it in conversations and reports.

**Data**

- Blockers: type (`asset`, `feedback`, `approval`, `access`, `other`), description, opened_on, resolved_on, revised_due_date.
- Engagement link.
- Audit history.

**Workflow**

1. Mark engagement blocked.
2. Choose reason and describe it.
3. Set revised due date.
4. Resolve when the client delivers.
5. Summary shows blocked days and current status.

**Calculation**

- `blocked_days = resolved_on ? resolved_on - opened_on : today - opened_on`.
- `cumulative_blocked_days` sums all resolved blockers.
- Revised due date history is audited.
- No monetary impact calculated automatically; the user can create a change request if needed.

**UI**

- Blocker list with status.
- “Waiting on client” badge.
- Timeline and revised date.
- Print summary section.

**Acceptance**

- Dates validated (no resolved before opened).
- Current vs historical blockers distinguished.
- Copy is neutral, not blaming.
- Audit trail exists.
- No separate paid module.

**Later:** client-visible blocker page, automatic reminders, calendar integration.

### 10.5 Deck Revision Budget

**Status:** Launch as fixed-scope preset; dedicated landing page later.

**User:** presentation designer.

**Job:** track slide count, revision rounds, feedback, and approved additional work without double counting.

**Data**

- Allowance line 1: `slides`, `latest`, included slides, rate per slide.
- Allowance line 2: `rounds`, `cumulative`, included rounds, rate per round.
- Deck versions: `engagement_versions` with version number, slide count, note, timestamp.
- Revision rounds: `revision_rounds`.
- Change requests: for extra slides/rounds, with overage coverage.

**Workflow**

1. Create deck scope with slides + rounds allowances.
2. Save a new version with the current slide count.
3. Log each revision round.
4. The summary shows unbilled slide/round overage.
5. Create a change request for the overage.
6. Create/regenerate an approval link.
7. On approval, the amount is billable; covered overage is no longer unbilled.
8. Export summary.

**Calculation**

- `delivered_slides = latest version quantity` (never the sum of versions).
- `slide_overage = max(0, delivered_slides - included_slides)`.
- `rounds_used = count of non-deleted revision rounds`.
- `round_overage = max(0, rounds_used - rounds_allowance_included - carry)`.
- `unbilled_overage = max(0, overage - approved coverage)` per allowance.
- `billable_total = sum(approved change request amounts)`.
- Automatic overage is not billable.

**UI**

- Version timeline with latest marked current.
- Slide count input.
- Round list.
- Separate slide and round cards.
- Change request prefilled from overage.
- Approval-link history.
- Summary and export.

**Acceptance**

- Slides/rounds are integers.
- Latest slide count replaces, not adds to, the delivered count.
- Rounds are counted once.
- Approved extras are billable; unbilled overage is not.
- No double charge.
- Version history is visible.
- CSV/print output.

**Later:** PDF/Keynote/Google Slides integration, thumbnails, feedback import.

---

## 11. Reusable components and integration strategy

### 11.1 Reuse from the free site

- `src/lib/finance/money.ts`, `percent.ts`.
- `src/lib/formatting/currency.ts`, `date.ts`, `number.ts`.
- `src/components/forms/*`.
- Design tokens and component classes from `global.css`.
- `SEO.astro` for marketing pages only.
- Country/currency lists for selectors.
- Test utilities and Playwright patterns.

### 11.2 New shared code

- `shared/types.ts` — pure TypeScript DTOs shared by app and Worker. No Zod in the browser.
- `worker/` — Hono app, Drizzle schema, repositories, validation, auth, billing, jobs.
- `src/components/pro/` — app components.
- `src/pages/app/index.astro` — app shell.
- `src/pages/approve/index.astro` — approval shell.
- `src/pages/pro/*` — marketing pages.

### 11.3 Free-to-Pro bridge

- After Google sign-in, offer import of:
  - Business profile (name, address, email, phone, website, tax ID label, currency, country).
  - Saved client names.
  - Optional document print log counts (not contents).
- Import only after explicit confirmation.
- Validate and cap every imported string.
- Never import a logo without explicit consent; if imported, upload through Tigris.
- Clear local data only after successful server write, or leave it and show “imported.”

### 11.4 Registry and navigation

- Add `Pro` / `Workspace` to header/footer.
- Add Pro marketing pages to the tool/registry data where appropriate.
- Command palette: add “SoloYolo Pro” and “Open workspace”; do not expose client data.
- Keep free-tool ordering and SEO intact.

### 11.5 Ads and analytics

- Free pages: existing GTM/AdSense behavior unchanged.
- App/approval: no GTM, no ads, no consent banner.
- Server-side product events only.
- Update `scripts/check-production-build.mjs` to know which routes are app/approval and exempt them from GTM/noindex assumptions.
- Update network E2E tests to allow only the API origin from app pages.
- Keep the free-site “no unapproved third party” tests strict.

---

## 12. Deployment and costs

### 12.1 Deployment topology

- **Pages:** existing static site + `/pro`, `/app`, `/approve` shells.
- **Worker:** `api.soloyolotools.com`.
- **Turso:** production DB.
- **Tigris:** `files.soloyolotools.com`.
- **Dodo:** hosted checkout and webhooks.
- **Google Cloud:** OAuth client.

### 12.2 CI/CD

Keep existing free-site workflows. Add:

- Worker typecheck/lint.
- Unit tests (per-allowance ledger, latest-wins, rounds, approval lifecycle, entitlements, FX, no-double-counting).
- Integration tests against local libSQL.
- Migration dry-run.
- Deploy staging on PR.
- Deploy production on tag/manual approval.
- Post-deploy smoke: health, auth start, public approval 404, free page 200.
- Secret scan and dependency audit for the worker too.

### 12.3 Secrets

Worker secrets:

- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `SESSION_SECRET` (if signed cookies/state)
- `DODO_PAYMENTS_API_KEY`
- `DODO_PAYMENTS_WEBHOOK_KEY`
- `DODO_PAYMENTS_ENVIRONMENT`
- `TIGRIS_ACCESS_KEY_ID`
- `TIGRIS_SECRET_ACCESS_KEY`
- `TIGRIS_ENDPOINT`
- `TIGRIS_BUCKET`
- `TIGRIS_PUBLIC_BASE_URL` (e.g. `https://files.soloyolotools.com`)
- `APP_ORIGIN`
- `API_ORIGIN`
- `FX_API_BASE_URL` (optional; default `https://api.frankfurter.dev`)

No secret in `PUBLIC_*` or the repo.

### 12.4 Cost model

| Item | Launch | At ~100 paying users |
|---|---:|---:|
| Cloudflare Pages | $0 | $0 |
| Worker API | $0 free or $5/mo | $5/mo |
| Turso | $0 free tier | $0–29/mo |
| Tigris | $0 free tier | $0–5/mo |
| Google OAuth | $0 | $0 |
| Frankfurter v2 | $0 (no key, no quota; public API) | $0 |
| Dodo Payments | Per-transaction fee (verify current schedule) | Dominant variable cost |
| Turnstile | $0 | $0 |
| **Fixed infrastructure** | **~$0–5/mo** | **~$5–35/mo** |

At $9/month, model payment fees at roughly 5% + fixed fee. At $90/year, the percentage is lower. Do not promise a specific fee until Dodo confirms the merchant rate.

### 12.5 Backup and disaster recovery

- Nightly logical export to Tigris.
- 7-day retention; prefer provider PITR if available.
- Restore drill before launch.
- Document RPO/RTO: RPO 24h, RTO 4h for MVP.
- If Turso is unavailable, API returns 503 with a clear message; free site stays up.

### 12.6 Runbook

- Deploy API.
- Rotate secrets.
- Restore DB from backup.
- Disable signups/checkout in an incident.
- Revoke all sessions.
- Reconcile Dodo webhooks.
- Roll back Pages/Worker.
- Contact Dodo support.
- Incident communication template.

---

## 13. Testing and acceptance

### 13.1 Test pyramid

- Unit: pure ledger, FX, token, entitlement logic.
- Integration: repositories against local libSQL, auth callbacks, webhooks.
- E2E: full user journeys on app + approval page.
- Security: IDOR, CSRF, XSS, token, file, webhook.
- Accessibility: axe + keyboard + screen reader.
- Performance: API p95, app LCP/INP.
- Regression: existing free-site suite.

### 13.2 Unit tests

- Retainer calculations: multiple allowances, carryover, usage, overage, rounding.
- Fixed-scope calculations: words/slides (latest-wins), rounds (cumulative), overage.
- Multiple allowance lines do not leak quantities or totals into each other.
- Latest version replaces previous delivered quantity; versions never sum.
- Revision rounds count once; deletion is audited.
- Approved change request coverage reduces unbilled overage exactly once.
- Automatic overage is never added to billable total.
- Declined/cancelled change requests contribute zero.
- `covers_overage_qty <= approved_qty`; coverage effect is capped at current overage.
- Excess coverage after later corrections is flagged, not rejected.
- FX conversion, direction (base per quote), inversion, rounding, and stale/manual rates.
- Frankfurter v2 response parsing, provider attribution, and fallback behavior.
- Approval token generation/hash/expiry/revocation/regeneration state machine.
- Entitlement state machine: trial, paid, grace, canceled-until-period-end, read-only.
- One trial per user; no reset after workspace deletion.
- CSV formatting.
- Input validation limits.
- Date/period boundaries (month end, leap year, timezone).

### 13.3 Integration tests

- Every repository scopes by workspace.
- Cross-tenant read/update attempts return 404.
- Google callback creates user/session/workspace once.
- One active workspace per user enforced by the database.
- Session revocation.
- Trial start once per user; workspace deletion does not reset it.
- Entitlement transitions across Dodo webhook events.
- Dodo webhook signature valid/invalid/replay.
- Approval link create/regenerate/revoke/expire/decide transitions.
- Change request approved amount is immutable.
- Multiple allowances persist and query correctly.
- Latest version and revision-round aggregates.
- Cached FX rates are reused; no external Frankfurter call on normal app requests.
- Frankfurter failure falls back to the last cached rate with a stale flag.
- Idempotency keys.
- File presign/confirm/delete.
- Migration application.

### 13.4 E2E tests

1. Sign in with Google (mock provider in test).
2. Create workspace; base currency.
3. Import local clients.
4. Create client and retainer engagement with hours + requests allowances.
5. Log usage; see per-allowance utilization and unbilled overage.
6. Create change request for overage; create link.
7. Regenerate link; old link fails; new link works.
8. Open approval link in mobile viewport; approve.
9. See approved amount in summary/CSV; unbilled overage reduced; no double charge.
10. Create fixed-scope engagement with words + rounds; save two versions; latest wins.
11. Log rounds; create overage change request; approve.
12. Revoke an unused link; change request returns to draft.
13. Add blocker and revised due date.
14. Start checkout (Dodo test mode); activate; see paid state.
15. Cancel via portal; see access until period end.
16. Trial expiry → read-only; writes blocked; export allowed.
17. Export account; delete account.

### 13.5 Security tests

- IDOR matrix for all IDs.
- Approval token: wrong token, expired, revoked, reused, cross-workspace.
- Regeneration: old token invalid; new token works; only one active link.
- Decision immutability: conflicting decision returns 409; approved amount cannot be edited.
- Expired/revoked link returns 410 with no data.
- CSRF: missing/wrong Origin/token.
- XSS payloads in client name, notes, change request, file name, version label.
- File upload: wrong type, oversized, SVG/HTML, path traversal, workspace quota exceeded.
- Webhook: invalid signature, stale timestamp, replay.
- Rate limit: auth, public approval, API.
- CSP: app routes only allow API/Tigris/Google redirect; no unsafe-inline.
- Entitlement bypass: direct API calls without active subscription or trial.
- One-trial abuse: new workspace/delete/recreate does not reset trial.
- Workspace ownership: cannot access another user’s workspace.

### 13.6 Accessibility

- axe on dashboard, client, engagement, change request, approval, billing.
- Keyboard-only approval flow.
- Focus management after dialogs.
- Screen-reader labels for utilization, money, status.
- Contrast in light/dark.
- Mobile tap targets ≥44px.

### 13.7 Performance

- API p95 <500ms; p99 <1s at normal load.
- <10 DB queries per API request where possible.
- FX rates are read from Turso, never fetched from Frankfurter during a normal request.
- App LCP <2.5s on mobile; INP <200ms.
- Approval page LCP <1.5s on 4G.
- No layout shift from ads (no ads in app).
- Bundle budget: app shell JS <150KB gzipped initial; lazy-load heavy screens.
- Lighthouse mobile ≥90 for marketing pages; app ≥85.

### 13.8 Regression

- Existing 676 unit tests remain green.
- Existing E2E suite adapted only for deliberate route/GTM/noindex changes.
- Free tool URLs and content unchanged.
- Sitemap still contains the free pages; app/approval excluded.
- Ads/consent tests unchanged on free pages.
- Secret scan and dependency audit pass.

### 13.9 Launch gate

- [ ] All Sprint 0–6 acceptance criteria met.
- [ ] Cross-tenant security tests pass.
- [ ] Multiple-allowance, latest-wins, revision-round and no-double-counting tests pass.
- [ ] Approval link create/regenerate/revoke/expire/decide history verified.
- [ ] Dodo live checkout + webhook verified with a real low-value transaction.
- [ ] Trial → paid → cancel → expire verified; trial does not reset.
- [ ] Backup restore verified.
- [ ] Legal pages published and reviewed.
- [ ] Free-site regression suite green.
- [ ] Accessibility and performance gates pass.
- [ ] Monitoring/alerts live.
- [ ] Rollback plan tested.

---

## 14. Sprints

The sequence below is optimized for the fastest commercially viable MVP. It is deliberately narrow. Do not start Sprint 7 until there are paying customers or clear activation data. If a sprint slips, apply the scope cut order in Section 3.3 before extending the timeline; never cut security, tenant isolation, billing correctness, or free-site regression.

### Sprint 0 — Discovery lock and foundation

**Objective:** remove technical unknowns before writing product code.

**Dependencies:** none.

**Tasks**

- [x] Lock product decisions (this document).
- [x] Write ADRs for: Pages + separate Worker, Turso, Tigris, Google-only auth, Dodo, internal trial, multi-currency, no email notifications — `docs/pro/adr/` (8 ADRs + index).
- [x] Produce ERD and final schema draft covering multiple allowances, versions, revisions, approval links/decisions, trial/entitlements — `docs/pro/sprint-0/erd.md`, `schema-draft.md` (22 tables, 52 indexes, DDL executed in SQLite).
- [x] Produce API contract (`shared/types.ts` + endpoint list) — `docs/pro/sprint-0/api-contract.md`.
- [x] Write the billing/counting invariant test list before implementation — `docs/pro/sprint-0/invariant-test-list.md` (95 tests, red-first double-counting regression).
- [x] Produce low-fidelity wireframes for dashboard, allowance editor, engagement, version timeline, change request, approval, billing — `docs/pro/sprint-0/wireframes.md`.
- [x] Write threat model and tenant-isolation test matrix — `docs/pro/sprint-0/threat-model.md`, `tenant-isolation-tests.md`.
- [ ] Create Google Cloud project + OAuth clients for local/staging/production. **Blocked:** user-owned setup; exact redirect URIs in `docs/pro/sprint-0/provider-setup.md`.
- [ ] Create Turso dev/staging/production databases and tokens. **Blocked:** user-owned setup; primary region still to be measured.
- [ ] Create Tigris buckets + `files.soloyolotools.com` custom domain. **Blocked:** user-owned setup.
- [ ] Create Dodo test account, products, prices, webhook endpoint. **Blocked:** user-owned setup, including India KYC/fees.
- [ ] Create Cloudflare API token and Worker/staging route. **Blocked:** Wrangler is OAuth-logged-in, but no CI API token is set; route/deploy follows the token.
- [~] Spike: Turso `@libsql/client/web` + Drizzle migration from a Worker — local `drizzle-kit` migration applied to libSQL, typed join and one-active-workspace constraint verified (`spikes/libsql-drizzle/`). Remote staging run pending credentials.
- [~] Spike: Dodo checkout session + webhook signature in a Worker — SDK `unwrap` verification implemented and unsigned payload rejected (`spikes/dodo-webhook.ts`). Real checkout and signed test event pending credentials.
- [~] Spike: Tigris presigned PUT/GET from a Worker — Web-Crypto SigV4 signing verified (`spikes/tigris-presign.ts`). Real private bucket PUT/GET pending credentials.
- [x] Spike: Frankfurter v2 from a Worker; verify required pairs, rate direction, `expand=providers`, caching and failure fallback — all seven USD pairs (including AED) verified live on 2026-12-05; v2 endpoint is `/v2/rates`, AED is a peg row; recorded as D-36.
- [~] Spike: Google OAuth callback on a Worker + session cookie across subdomains — state/nonce/PKCE/JWKS/session helpers and a Hono Worker implemented (`spikes/oauth.ts`, `spikes/worker/`); `/health` returned 200 with route CSP and `noindex` locally. Real callback pending Google credentials.
- [x] Spike: route-specific CSP for `/app` and `/approve` — `spikes/csp.ts`; strict no-inline, no-ads/no-GTM policy verified in the local Worker headers.
- [x] Draft legal/privacy/security copy outline — `docs/pro/sprint-0/legal-outline.md`.

**Progress note (2026-12-05):** `pnpm verify` green — secret scan, typecheck, lint, 700 unit tests and a 40-page free-site build; `pnpm test:e2e` green — 962 passed, 14 known skips across desktop, mobile, tablet and four browsers. Full results and commands: `docs/pro/sprint-0/spike-results.md`. Sprint 0 is **not closed**: the five provider-account tasks and the staging portions of four spikes remain blocked on user setup.

**Deliverables**

- ADR set.
- ERD + schema.
- API contract.
- Wireframes.
- Threat model.
- Working provider spikes.
- Legal outline.

**Acceptance**

- Every spike works in a staging environment.
- No production free-site changes.
- Dodo India merchant eligibility confirmed.
- Turso region latency measured from a Worker.
- Tigris presigning confirmed on Workers.
- Frankfurter v2 coverage, rate direction, caching and fallback confirmed.
- CSP/CORS approach confirmed.

**Testing**

- Manual spike verification.
- Unit tests for token/JWT/state helpers.
- No E2E yet.

---

### Sprint 1 — Backend and infrastructure

**Objective:** a deployable, observable, tenant-safe API skeleton with migrations.

**Dependencies:** Sprint 0.

**Tasks**

- [ ] Create `worker/` with Hono, TypeScript, Wrangler config.
- [ ] Add `drizzle-orm` + `@libsql/client/web` + `drizzle-kit`.
- [ ] Implement schema from Section 6, including allowances, versions, revisions, approval links and decisions.
- [ ] Generate and review initial migration.
- [ ] Add migration runner/CI job.
- [ ] Add repository layer with mandatory `workspaceId`.
- [ ] Add database constraints for one active workspace, one active approval link, and one decision per change request.
- [ ] Add request ID, error envelope, validation middleware.
- [ ] Add CORS for `https://soloyolotools.com` and preview origins.
- [ ] Add security headers for API responses.
- [ ] Add rate-limit hooks (WAF + app counters).
- [ ] Add `/api/v1/health`.
- [ ] Add structured logging with redaction.
- [ ] Add nightly compressed Turso → Tigris backup cron with 7-day retention and restore test.
- [ ] Add Worker CI (typecheck, lint, unit, integration, migration dry-run).
- [ ] Deploy staging API.
- [ ] Add staging smoke tests.

**Deliverables**

- Staging API.
- Database + migration.
- CI pipeline.
- Health/logging/backups.

**Acceptance**

- Migration applies cleanly to a fresh DB.
- Health returns 200.
- CORS rejects unknown origins.
- Logs contain no PII.
- Database constraints for one workspace, one active link, and one decision pass integration tests.
- Backup runs and a test restore succeeds.
- No free-site changes.

**Testing**

- Repository unit tests.
- Tenant-scope integration tests.
- Migration up/down (where supported).
- CI runs on PR.

---

### Sprint 2 — Authentication, workspace, and app shell

**Objective:** a user can sign in with Google, get a workspace, and see the app shell.

**Dependencies:** Sprint 1.

**Tasks**

- [ ] Implement Google OAuth start/callback with state, nonce, PKCE.
- [ ] Implement `users`, `sessions`, `workspaces`, `workspace_members`.
- [ ] Issue HttpOnly session cookie with correct domain.
- [ ] Implement `/me`, logout, session revocation.
- [ ] Implement workspace creation and onboarding with one active workspace per user.
- [ ] Set `trial_started_at` and `trial_ends_at` once per user.
- [ ] Enforce no trial reset after workspace deletion.
- [ ] Implement entitlement stub (`trial`/`read_only`).
- [ ] Build `/app/` shell with hash routing and auth guard.
- [ ] Build onboarding UI: workspace name, base currency, timezone.
- [ ] Implement local data import (profile + client names) with consent.
- [ ] Implement account export skeleton and deletion request.
- [ ] Add app `noindex`/CSP headers.
- [ ] Add app E2E auth test with mocked Google.

**Deliverables**

- Google sign-in.
- Workspace.
- App shell.
- Local import.
- Account basics.

**Acceptance**

- Sign-in works on desktop and mobile.
- Session survives refresh; logout clears it.
- Cross-tenant access returns 404.
- One active workspace per user is enforced.
- Trial starts once per user and never resets after workspace deletion.
- App is noindex and has no GTM/ads.
- Import validates and caps strings.

**Testing**

- Auth integration tests.
- Session expiry/revocation.
- CSRF/Origin tests.
- Local import validation.
- E2E sign-in/onboarding.

---

### Sprint 3 — Core ledger and retainer template

**Objective:** a freelancer can manage clients, retainers, periods, usage, and summaries.

**Dependencies:** Sprint 2.

**Tasks**

- [ ] Clients CRUD + archive.
- [ ] Engagements CRUD + archive.
- [ ] Multiple allowance lines per engagement.
- [ ] Retainer/change budget template with minutes + requests defaults.
- [ ] Billing period generation and close.
- [ ] Usage entries per allowance + quick add.
- [ ] Per-allowance period totals and transactional updates.
- [ ] Summary calculations per allowance (included, used, remaining, overage, carry).
- [ ] Latest-wins and additive measurement modes.
- [ ] Frankfurter v2 daily FX cache + snapshot with provider attribution.
- [ ] Multi-currency summary and base equivalents; stale-rate warning; manual override.
- [ ] CSV export.
- [ ] App dashboard.
- [ ] Client list/detail.
- [ ] Engagement ledger UI with allowance cards.
- [ ] Mobile layouts.
- [ ] Empty states and validation.

**Deliverables**

- Usable retainer ledger for web devs/designers and social/consultants.
- CSV export.
- Dashboard.

**Acceptance**

- A user can create a client and retainer in under two minutes.
- An engagement can hold two allowance lines without cross-contamination.
- Usage totals are exact per allowance.
- Period close locks entries.
- Carryover cap enforced per allowance.
- Unbilled overage is displayed but never billable by itself.
- FX rates come from cache with a clear as-of date; stale/manual rates are flagged.
- CSV totals add up.
- Mobile usable at 390px.

**Testing**

- Unit: ledger math, period boundaries, rounding.
- Integration: transactions, tenant scope.
- E2E: create client → retainer → usage → close → CSV.
- Accessibility: dashboard/engagement.

---

### Sprint 4 — Change requests, approvals, fixed-scope, blockers, files

**Objective:** the core commercial loop: request extra work, get client approval, attach proof, bill it.

**Dependencies:** Sprint 3.

**Tasks**

- [ ] Change requests CRUD + status, scoped to an allowance and period.
- [ ] Overage coverage (`covers_overage_qty`) and prefilled create-from-overage flow.
- [ ] Approval link creation, regeneration, revocation, expiry.
- [ ] Expiry sweep returns undecided pending requests to draft.
- [ ] Public approval API with minimal DTO.
- [ ] `/approve/` shell with token fragment handling.
- [ ] Approve/decline + note + immutable decision.
- [ ] Approval link history + audit events.
- [ ] Approved extras feed summary/CSV; unbilled overage reduced exactly once.
- [ ] Blockers CRUD + revised due dates.
- [ ] Fixed-scope template: words + rounds, slides + rounds.
- [ ] Browser word counter (text stays local; count + hash sent).
- [ ] Writer draft/deck version history (latest-wins).
- [ ] Revision round tracking (cumulative).
- [ ] Tigris attachment flow (presign, confirm, download, delete, 50 MB workspace quota).
- [ ] Print-friendly client summary.
- [ ] Mobile approval page.
- [ ] Rate limits and token abuse tests.

**Deliverables**

- End-to-end approval loop.
- Fixed-scope template.
- Blocker tracking.
- File attachments.
- Print report.

**Acceptance**

- Send link → client approves → summary updates in one flow.
- Token is single-purpose, expiring, revocable, regenerable.
- Only one active link exists per change request.
- Approval page exposes only one request.
- Approved amount is immutable; conflicting decisions return 409.
- Latest version replaces previous word/slide count.
- Rounds count once.
- No double charge between overage and approved change requests.
- No cross-tenant data.
- Files are type/size limited and private.
- Print report is client-safe.

**Testing**

- Security: token, IDOR, XSS, rate limit, file abuse.
- E2E: mobile approval flow.
- Unit: fixed-scope math, word count rule.
- Accessibility: approval page.

---

### Sprint 5 — Billing, trial, and entitlements

**Objective:** convert trial users to paid and enforce access server-side.

**Dependencies:** Sprint 4.

**Tasks**

- [ ] Create Dodo products/prices for monthly/annual.
- [ ] Implement checkout session creation.
- [ ] Implement customer portal session.
- [ ] Implement Dodo webhook handler with signature verification.
- [ ] Store webhook events idempotently.
- [ ] Implement subscription state machine (`active`, `past_due`, `on_hold`, `canceled`, `expired`).
- [ ] Implement entitlement resolver: paid > grace > trial > read-only.
- [ ] Implement trial expiry → read-only.
- [ ] Enforce one trial per user and one workspace per user.
- [ ] Implement grace period and on-hold behavior.
- [ ] Build billing screen with entitlement state.
- [ ] Build paywall/read-only UI.
- [ ] Block workspace deletion while a live subscription exists, or cancel at period end.
- [ ] Add billing product events.
- [ ] Test with Dodo test mode and a real low-value live transaction before launch.

**Deliverables**

- Paid subscription.
- Trial enforcement.
- Customer portal.
- Entitlements.

**Acceptance**

- Trial starts once, expires correctly, never resets.
- Paid subscription always outranks trial.
- Checkout activates Pro.
- Webhook updates status idempotently.
- Cancel keeps access until period end.
- Failed payment enters grace then read-only.
- Read-only blocks writes but allows export.
- Direct API calls are blocked without entitlement.
- No client-side entitlement trust.
- Workspace deletion with a live subscription is handled safely.

**Testing**

- Webhook signature/invalid/replay.
- Entitlement matrix.
- E2E trial → checkout → active → cancel → expire.
- Billing accessibility.

---

### Sprint 6 — Launch hardening, marketing, legal, and production

**Objective:** make the MVP safe and commercially launchable without damaging the free site.

**Dependencies:** Sprint 5.

**Tasks**

- [ ] Build `/pro/`, `/pro/pricing/`, `/pro/retainers/` marketing pages.
- [ ] Add Pro nav/footer links.
- [ ] Add home secondary CTA and contextual CTAs.
- [ ] Update home FAQ, About, privacy, terms, disclaimer, `SECURITY.md`.
- [ ] Publish DPA/subprocessor list and refund/cancellation policy.
- [ ] Add JSON-LD/Offer to Pro pages.
- [ ] Update sitemap filter and production checks.
- [ ] Add route-specific `_headers` for app/approval.
- [ ] Add API/Tigris domains to app CSP only.
- [ ] Run accessibility/performance audits.
- [ ] Add monitoring/alerts.
- [ ] Run backup restore drill.
- [ ] Write launch runbook and rollback plan.
- [ ] Update README and docs.
- [ ] Final free-site regression.
- [ ] Production deploy.

**Deliverables**

- Launch-ready Pro.
- Updated legal/SEO.
- Monitoring/runbook.
- Green regression suite.

**Acceptance**

- Free tools unchanged and tests green.
- App/approval noindex and no GTM/ads.
- Pro pages indexable and canonical.
- CSP strict.
- Legal pages accurate.
- Restore drill passed.
- Rollback tested.
- Launch checklist complete.

**Testing**

- Full E2E suite.
- Security regression.
- Accessibility/performance.
- Production smoke.
- SEO/sitemap checks.

---

### Sprint 7 — Post-launch expansion (only after validation)

**Objective:** expand based on real usage, not assumptions.

**Candidates**

- [ ] Email approval notifications/reminders.
- [ ] Writer/Deck dedicated landing pages and presets.
- [ ] Client-visible engagement summary link.
- [ ] Team invites/roles.
- [ ] Regional pricing/PPP.
- [ ] Invoice generator deep-link with prefilled extras.
- [ ] PWA.
- [ ] More file types/virus scanning.
- [ ] Integrations (Google Drive, Figma, QuickBooks/Xero).
- [ ] Advanced reports/forecasting.

**Gate:** do not start until at least 20 paying workspaces or clear activation/conversion data.

---

## 15. Risks and dependencies

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| Cross-tenant data leak | Critical | Medium | Repository scoping, IDOR tests, 404s, audit. |
| Approval token leak/replay | High | Medium | Hash at rest, fragment URL, expiry, revoke, rate limit. |
| Google-only excludes users | Medium | High | Measure conversion; add email OTP in Sprint 7 if needed. |
| Dodo merchant eligibility/fees | High | Medium | Confirm KYC/fees in Sprint 0; fallback to Polar/Lemon Squeezy. |
| Dodo webhook failure | High | Medium | Idempotency, replay, reconciliation job, alerts. |
| Multi-currency FX errors | High | Medium | Snapshot rates, manual override, show stale warning, no mixed sums. |
| Frankfurter has no SLA | Medium | Medium | Daily cache in Turso, last-known fallback, manual override, provider-specific query for audit, self-host only if SLA becomes required. |
| Frankfurter pair coverage gaps | Medium | Low | Verify INR/AED and all market pairs in Sprint 0; manual override/fallback for unsupported pairs. |
| Double counting overage + approved extras | Critical | High | Automatic overage is informational only; approved CRs are the only billable extras; invariant tests. |
| Multiple allowances leak totals | High | Medium | Per-allowance period snapshots, scoped queries, cross-allowance tests. |
| Latest-wins versions summed by mistake | High | Medium | Latest version query, never sum versions; E2E writer/deck test. |
| Approval link regeneration history lost | Medium | Medium | Separate `approval_links`/`approval_decisions`, audit events, old links revoked. |
| Trial reset via workspace deletion | Medium | Medium | Trial on `users`, immutable start/end, one workspace per user. |
| One-workspace limit blocks a real user need | Medium | Low | Ship with one; add multi-workspace after validating demand, with entitlement per workspace. |
| Tigris Workers compatibility | Medium | Medium | Spike in Sprint 0; fallback to R2 behind a storage interface. |
| Turso latency/region | Medium | Medium | Batch queries, choose region, measure p95, revisit. |
| File upload abuse | High | Medium | Type/size limits, private bucket, presigned URLs, no inline rendering. |
| Trust damage from “no account” copy | High | High | Clear free/Pro split, update legal/security pages, keep free tools unchanged. |
| SEO regression | High | Medium | Keep free URLs, noindex app, update checks deliberately. |
| Trial abuse | Medium | Medium | Google-only, one trial per user, rate limits, monitor. |
| Scope creep in build | High | High | Two templates, no PM/invoicing/AI, sprint gates. |
| Solo support load | Medium | High | Narrow MVP, in-app help, no email notifications. |
| Legal/DPA gaps | High | Medium | Publish DPA/subprocessors, legal review, deletion/export. |
| Existing CI assumptions break | Medium | High | Update production checks, route audits, sitemap. |

**External dependencies**

- Dodo merchant account/KYC and live products.
- Turso account/database/tokens.
- Tigris bucket/custom domain/credentials.
- Google Cloud OAuth consent screen and clients.
- Cloudflare DNS/API token/Worker route.
- Legal review for privacy/terms/DPA.
- Brand assets and copy.

---

## 16. Decision log

| ID | Decision | Status |
|---|---|---|
| D-01 | Beachheads: web devs/designers + social media managers/consultants. | Locked |
| D-02 | Launch templates: retainer/change budget + fixed-scope meter. | Locked |
| D-03 | Markets: eight existing markets, English UI, USD pricing. | Locked |
| D-04 | Seller: India; payment provider Dodo Payments (MoR). | Locked |
| D-05 | Auth: Google-only. | Locked |
| D-06 | Free/Pro: no permanent free account; 14-day trial; free tools stay free. | Locked |
| D-07 | Price: $9/month or $90/year. | Locked |
| D-08 | Trial: 14 days, no card, internal trial; Dodo subscription at conversion. | Locked |
| D-09 | Database: Turso. | Locked |
| D-10 | File storage: Tigris. | Locked |
| D-11 | Approval access: secret link only; single change request. | Locked |
| D-12 | Client Delay: cross-cutting blocker feature, not a module. | Locked |
| D-13 | Ads: no ads in app/approval; free pages remain ad-supported. | Locked |
| D-14 | Free-site integration: Pro nav + contextual CTAs, no modals. | Locked |
| D-15 | Workspace: single owner at launch. | Locked |
| D-16 | Currency: multi-currency totals with base-currency FX snapshots. | Locked |
| D-17 | Invoicing: CSV + deep-link to free invoice generator; no invoicing clone. | Locked |
| D-18 | Notifications: copy link only; no email at launch. | Locked |
| D-19 | Exports: CSV + print-friendly report. | Locked |
| D-20 | Analytics: minimal server-side aggregate events; no GTM in app. | Locked |
| D-21 | Data region: nearest core market; default Ireland, revisit after 20 workspaces. | Locked |
| D-22 | Mobile: responsive web app; no PWA/native at launch. | Locked |
| D-23 | Product name: SoloYolo Pro. | Locked |
| D-24 | Build strategy: fastest viable MVP, no over-engineering. | Locked |
| D-25 | Multiple allowance lines per engagement, each with its own unit and measurement mode. | Locked |
| D-26 | Automatic overage is informational only; approved change requests are the only billable extras at launch. | Locked |
| D-27 | Approval links are regenerable; decisions are immutable; full lifecycle is audited. | Locked |
| D-28 | One active workspace per user at launch; ownership unique. | Locked |
| D-29 | Trial is user-level, starts once at first workspace creation, never resets. | Locked |
| D-30 | Writer/deck versions are latest-wins; revision rounds are cumulative. | Locked |
| D-31 | A declined change request requires a new change request; decisions are never edited. | Locked |
| D-32 | Tigris file uploads remain launch-blocking, within the 50 MB workspace quota. | Locked |
| D-33 | Approval links default to 30 days, maximum 90 days. | Locked |
| D-34 | FX source: Frankfurter v2 public API (`api.frankfurter.dev`), cached daily in Turso. No self-hosting at launch. | Locked |
| D-35 | Use Frankfurter blended reference/mid rates for reporting; use provider-specific rates only if compliance/audit needs them. | Locked |
| D-36 | Frankfurter v2 is called at `GET /v2/rates` on `api.frankfurter.dev`; `expand=providers` returns a per-record provider array. Verified live on 2026-12-05: all seven USD pairs including AED are covered, and AED is a synthesized peg row with all providers excluded. Implementation detail of D-34/D-35, not a change of provider. | Confirmed 2026-12-05 |

---

## 17. Open questions and assumptions to close

- [ ] Confirm Dodo merchant acceptance for the Indian entity and exact fee schedule.
- [ ] Confirm Dodo subscription/on-hold/cancellation semantics with a test subscription.
- [ ] Confirm Tigris presigned URL generation on Workers and custom-domain behavior.
- [ ] Confirm Turso region latency and free-plan limits.
- [x] Confirm Frankfurter coverage for all required pairs (especially INR/AED) and the fallback for any missing pair — all seven USD pairs verified live 2026-12-05; AED is a peg row; unsupported pairs still use last-known rate + stale flag + manual override (D-36).
- [ ] Confirm whether a future SLA requirement would justify self-hosting Frankfurter; not launch.
- [ ] Confirm first-cohort geography to finalize Turso region.
- [ ] Confirm whether non-Google sign-in demand justifies email OTP after launch.
- [ ] Confirm legal review owner and jurisdiction.
- [ ] Confirm launch pricing/grandfathering.
- [ ] Confirm whether writer/deck need feedback items at launch or only version/round history.
- [ ] Confirm whether automatic overage billing should ever be offered post-launch; it is informational-only at launch.
- [x] One active workspace per user confirmed.
- [x] Declined change request requires a new request confirmed.
- [x] Tigris uploads are launch-blocking confirmed.
- [x] Approval-link expiry 30 days default / 90 days maximum confirmed.

---

## 18. Definition of done

- [ ] Free site: all existing URLs, tools, content, ads, consent, local-only behavior, and tests unchanged except approved Pro CTAs.
- [ ] Pro: Google sign-in, one workspace per user, clients, engagements, multiple allowances, usage, versions, revisions, change requests, approval links, decisions, blockers, files, summaries, exports.
- [ ] Billing: user-level trial, checkout, webhooks, entitlement resolver, portal, cancellation, expiry, safe workspace deletion.
- [ ] FX: Frankfurter v2 cached in Turso with as-of date, provider attribution, stale warning and manual override.
- [ ] Security: tenant isolation, one active workspace, token lifecycle, immutable decisions, file security, webhook security, CSP, rate limits.
- [ ] Privacy: updated policy with free-vs-Pro scope, terms, DPA, subprocessors, deletion/export.
- [ ] Operations: monitoring, alerts, backups, restore drill, runbook, rollback.
- [ ] Quality: unit/integration/E2E/security/a11y/performance gates green, including no-double-counting tests.
- [ ] Commercial: a real user can sign up, track a retainer or fixed-scope project, see unbilled overage, send/regenerate an approval link, get an immutable approval, export the approved extra work, and pay for Pro.
