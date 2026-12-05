# SoloYolo Pro — Sprint 0 legal / privacy / security copy outline

Status: Sprint 0 draft outline. Update the live Privacy Policy, Terms, `SECURITY.md`, cookie policy, refund/cancellation copy and Pro marketing disclosures **before public launch** (TASKPRO §2.4, §8.8). Requires legal review for GDPR / UK GDPR and India DPDP readiness (§8.8); Dodo India merchant eligibility is still an assumption to close (§2.6, Sprint 0 acceptance).

"Exact claim" below means the wording must appear substantively (not necessarily verbatim) in the named section.

---

## 0. Non-negotiable invariants — cross-cutting claim register

These must survive every edit. Any copy that contradicts one of them is a bug.

| # | Invariant | Exact claim to preserve | Where it must appear | TASKPRO ref |
|---|---|---|---|---|
| 1 | Free tools are local-only / account-free | "Existing calculators and generators stay in your browser, never require an account, email or upload, and keep working exactly as before." | Privacy intro + collection; Terms free-tools; Security scope; home FAQ / About | preamble lines 21-28; §1.3, §2.4, §3.1, §8.7, §9.7 |
| 2 | Pro is opt-in cloud workspace | "Pro is a separate, opt-in, server-backed cloud workspace that you choose to create after Google sign-in." Replace "no account anywhere" / "no server" / "toolkit, not a subscription" / "no paid tier" with "no account for free tools; Pro is an opt-in cloud workspace." | Privacy intro; Terms scope; Security scope; About / home FAQ; marketing | preamble line 28; §1.3, §2.4, §8.7, §8.8 |
| 3 | Free pages keep consent-gated ads/analytics | "Free pages remain ad-supported and use consent-gated ads and analytics, unchanged; consent defaults are denied." | Privacy cookies/ads; Terms free-tools; Security; Cookie policy | §2.2, §8.8, §9.7, §11.5 |
| 4 | App / approval have no ads / no GTM | "The Pro app and client approval pages contain no ads, no Google Tag Manager, no consent banner, and are `noindex`." | Privacy cookies/analytics; Security; Cookie policy; Terms | preamble line 26; §2.4, §5.3, §8.4, §9.2, §9.8, §11.5 |
| 5 | No PII in analytics | "We send only aggregate, non-identifying product events. We never send client names, notes, amounts, file names or document contents to analytics." "Frankfurter receives only currency codes and dates." | Privacy analytics + subprocessors; Security logging/data protection; Terms billing/FX | §1.5, §3.2, §5.9, §5.13, §8.7, §8.9, §11.5 |
| 6 | Dodo is merchant of record | "Dodo Payments is the merchant of record for Pro subscriptions and handles checkout, payment processing and VAT/GST/sales tax. We never collect card details on our site." | Terms subscription/payments; Privacy payments; Billing disclosures; Security payments | preamble line 18; §1.3, §5.8, §8.6, §8.8 |
| 7 | Frankfurter attribution | "Exchange rates: Frankfurter (frankfurter.dev). Rates are cached reference/mid rates, not live trading quotes or tax/accounting advice." | Terms FX/billing; Privacy subprocessors + data source note; Security third parties; reports/CSV | §5.9, §8.7, §8.8 |
| 8 | Deletion retains only opaque Google subject | "Account deletion removes your workspace data and files. We retain only a pseudonymous/opaque Google subject identifier (and minimal billing references) solely for trial-abuse prevention, fraud prevention and legal compliance." | Privacy retention/deletion + rights; Terms data ownership/deletion; Security retention | §1.4, §6.2 (`users.google_sub`), §8.7, §8.10 |

Additional scope facts: one active workspace per user and one trial per Google identity, trial never resets (§1.4, §5.8); no client accounts, no email notifications, Google sign-in only (§1.6, §5.7, §5.10).

---

## 1. Privacy Policy

### 1.1 Introduction / scope of this policy
- Split the policy explicitly into **Free tools** and **Pro**; state the site currently offers both (§1.3, §8.8).
- Claim: free tools are browser-local and account-free (invariant 1); Pro is opt-in and server-backed (invariant 2) (preamble line 28; §2.4, §8.7).
- Link to Security page and DPA availability.

### 1.2 Information we collect — Free tools
- Claim: nothing is transmitted to us; data stays in `localStorage` (business profile, saved client names, print log counts, region/rate, timer); no account, no upload (§2.2, §8.7, §9.7, §11.3).
- Note import into Pro happens only after explicit confirmation; a logo is never imported without consent (§11.3).

### 1.3 Information we collect — Pro
- Google profile only: `google_sub`, email, name, optional avatar URL; **we do not retain Google access tokens** (§5.7, §6.2).
- Workspace/client/engagement data: allowances, usage entries, version snapshots (counts + hashes, not manuscript text), revision rounds, change requests, approval decisions, blockers (§6.2, §8.7).
- Files: PDF/PNG/JPEG/WebP proof attachments you choose to upload to private Tigris storage (§5.6, §8.5, §8.7).
- Claim: we do **not** collect client email unless the user explicitly adds it; approval links do not require it (§8.7).

### 1.4 Cookies and tracking
- Essential session cookie only in the app (`HttpOnly`, `Secure`, `SameSite=Lax`), hashed server-side, 30-day lifetime (§5.7).
- Claim: GTM/GA4 and AdSense run **only on free/marketing pages with consent**; Consent Mode v2 defaults denied (§2.2).
- Claim: **no GTM, no ads, no consent banner inside `/app` or `/approve`** (invariant 4; §5.3, §9.8, §11.5).

### 1.5 How we use information
- Operate the Pro workspace, enforce entitlements, store FX snapshots, and produce aggregate product events for improvement (§5.8, §5.9, §1.5).

### 1.6 Analytics promise
- Exact no-PII claim (invariant 5): no client names, notes, amounts, file names, document contents, tokens or approval token hashes in analytics or logs (§1.5, §5.13, §8.9).
- Claim: Frankfurter receives only currency codes and dates from our server (§5.9, §8.7).

### 1.7 Sharing and subprocessors
- List: **Google** (OAuth identity), **Cloudflare** (Pages + Worker), **Turso** (database), **Tigris** (files), **Dodo Payments** (merchant of record / payments / tax), **Frankfurter** (exchange-rate reference data) (§8.8, §5.5, §5.6, §5.8, §5.9).
- Claim: we do not sell personal data; Dodo is the merchant of record (invariant 6).

### 1.8 Payments and merchant of record
- Claim: Dodo hosts checkout and handles payment processing and international VAT/GST/sales tax; no card data on our origin (§5.8, §8.6).

### 1.9 International transfers
- Claim: data is processed by subprocessors in their regions (Turso primary region is a UK/EU/India/US compromise, to be revisited); GDPR/UK GDPR and India DPDP readiness (§5.5, §8.8).

### 1.10 Retention and deletion
- Active until deletion; deleted within 30 days; backups retained 7 days; billing records per Dodo/legal requirements (§8.7, §8.10).
- Exact opaque-`google_sub` claim (invariant 8) — one trial per user, never reset, workspace deletion does not restart it (§1.4, §6.2, §8.7).

### 1.11 Your rights and requests
- Access, export (CSV / print summary), correction, deletion; how to submit a request (§3.1, §8.10).

### 1.12 Security
- Summary + link to Security page (§8.2-§8.6, §5.13).

### 1.13 Changes to this policy / effective date / contact

---

## 2. Terms of Service

### 2.1 Acceptance and scope
- Free tools vs Pro split; no account for free tools, Pro opt-in after Google sign-in (invariants 1-2; §1.3, §8.8).

### 2.2 Free tools
- Unchanged behavior, local-only, no account/email gate, ad-supported with consent (invariants 1/3; §3.1, §9.7).
- No guarantee of accounting/tax correctness from free calculators (§1.1).

### 2.3 Pro subscription, trial and pricing
- Google-only sign-in; one owner / one active workspace (§5.7, §5.8).
- Trial: 14 days, no card, user-level, one per Google identity, never reset (§1.4).
- Price: $9/month or $90/year (two months free), USD (§1.4, §5.8).
- Auto-renew until cancelled; cancel anytime; access until period end; no refund promised outside Dodo policy; Dodo is merchant of record (invariant 6; §5.8, §8.6, §8.8).
- Deleting a workspace with a live subscription cancels or schedules cancellation at period end (§5.8).

### 2.4 Accounts and authentication
- Google OAuth, hashed session tokens, revocable on logout; no passwords / password reset / email provider at launch (§5.7, §8.2).

### 2.5 Client data and processor role
- User is controller, SoloYolo is processor for client data; DPA available on request; no client accounts (§8.8, §1.6).
- User is responsible for authority to send approval links to clients; approval links carry no login (§8.4).

### 2.6 Acceptable use
- No trial abuse, no malicious uploads; allowed file types PDF/PNG/JPEG/WebP, 10 MB/file, 50 MB/workspace, no virus scanning at launch (§8.5, §5.6, §1.4).

### 2.7 Data ownership, export and deletion
- User owns workspace data; CSV/print export; deletion per Privacy 1.10-1.11; opaque subject retained (invariant 8; §3.1, §8.10).

### 2.8 Billing and counting rules (plain-language user-facing)
- Automatic overage is an **estimate only**; it becomes billable only through an **approved change request**; one unit is never charged twice; approved amounts are immutable (§4.6).
- Currencies are explicit; FX snapshots are used for base equivalents (§5.9).

### 2.9 FX and disclaimer
- Frankfurter attribution + not live quotes / not tax or accounting advice (invariant 7; §5.9, §8.8).
- Pro is not accounting, invoicing, tax, time-tracking or AI software (§1.1, §1.6).

### 2.10 Limitation of liability / warranty disclaimer
- Service provided as-is; liability capped; no SLA on FX data (§5.9).

### 2.11 Changes to terms / governing law / contact

---

## 3. Security page (`SECURITY.md`)

### 3.1 Scope — replace the sitewide claim
- Remove the blanket "no accounts / no database / no server" statement. Replace with precise split: static free tools are local-only; Pro is opt-in, server-backed (invariant 2; §2.4, §8.8).

### 3.2 Free-site security posture
- Static client-side site; free tools write only to `localStorage`; strict hash-based CSP, HSTS, nosniff, referrer/permissions policy, frame denial; consent-gated ads/GTM (invariants 1/3; §2.2, §2.5, §11.5).

### 3.3 Pro architecture and tenant isolation
- Server-side Google OAuth (state, nonce, PKCE, ID-token verification); session tokens hashed at rest; `HttpOnly`/`Secure`/`SameSite=Lax` cookie; one active workspace per user; `workspace_id` scope on every tenant table; tenant isolation tests; 404 for cross-tenant access (§5.7, §8.2, §8.3).

### 3.4 Public approval links
- 256-bit token in URL fragment only; SHA-256 hash stored; 30-day default / 90-day max expiry; regenerate/revoke/expire with audit history; no token in logs, analytics or Referer; rate limit/lockout; `noindex`, no ads, no GTM (invariant 4; §8.4, §5.3).

### 3.5 Files
- Private Tigris bucket, presigned PUT/GET only, short expiry; content-type and size allowlist; no SVG/HTML/executables/archives; download as attachment with nosniff; 50 MB workspace quota; **no virus scanning at launch — document this limitation** (§5.6, §8.5).

### 3.6 Payments
- Dodo hosted checkout, webhook signature verification with raw body, idempotency, no card data on our origin, server-side entitlement checks, 7-day grace + read-only (invariant 6; §5.8, §8.6).

### 3.7 Data protection and logging
- TLS in transit, provider encryption at rest; data minimization; no manuscript text/native decks stored by default (§8.7).
- No PII in logs: redact tokens, cookies, emails, names, notes, amounts, file names; log request ID, route, status, duration, error code, workspace hash; retain logs 30 days (invariant 5; §5.13, §8.9).
- No PII in analytics; Frankfurter gets currency codes + dates only (§1.5, §5.9).

### 3.8 Retention, backups and deletion
- 7-day backup retention with tested restore; account deletion removes tenant rows/files within 30 days; only opaque Google subject + minimal billing references retained (invariant 8; §8.10, §8.7).

### 3.9 Monitoring and incident response
- Workers Logs, alerts on 5xx/auth/webhook failures and stale FX >48h, uptime checks, runbook (§5.13, §8.9).

### 3.10 Third parties and data sources
- Subprocessor list; Frankfurter attribution and reference-rate limitation (invariants 6/7; §8.8, §5.9).

### 3.11 Responsible disclosure / security contact

---

## 4. Pro billing and trial disclosures (site + app + checkout)

### 4.1 Trial
- 14 days, no card; belongs to the **user**, not the workspace; starts once at first workspace creation; never reset by deleting a workspace, signing out, or creating another; one trial per Google identity; abuse controls (rate limits, optional Turnstile); on expiry workspace becomes read-only, data retained, checkout reactivates (§1.4, §5.8).

### 4.2 Plans and pricing
- $9/month, $90/year (two months free), USD; optional launch-price grandfathering is undecided and must not be promised until locked (§1.4, §5.8, §1.11 note).

### 4.3 Merchant of record and checkout
- Dodo Payments is merchant of record; hosted checkout via top-level navigation; no card fields on our origin; Dodo handles VAT/GST/sales tax; customer portal for manage/cancel; no refund outside Dodo policy (invariant 6; §5.8, §8.6, §8.8).

### 4.4 Renewal, cancellation, grace
- Auto-renew until cancelled; cancel anytime; access until period end; 7-day grace after failed payment then read-only; workspace deletion with live subscription cancels/schedules at period end (§5.8, §8.6, §8.8).

### 4.5 Read-only mode
- Permitted: sign-in, view, export, billing/portal, delete. Blocked: creating/editing clients, engagements, allowances, usage, versions, revisions, change requests, approval links, blockers and files (§5.8).

### 4.6 Entitlement states
- `pro`, `pro_until_period_end`, `pro_grace`, `trial`, `read_only`; paid subscription always wins over trial; entitlement computed server-side, never from a client `isPro` flag (§5.8).

### 4.7 Amounts and FX
- Amounts carry explicit currency + FX snapshot; base equivalents use Frankfurter cached reference/mid rates, not live quotes; attribution in app data-source note, reports and CSV (invariant 7; §5.9, §8.8).

### 4.8 Billing vs overage
- Only approved change requests are billable; automatic overage is informational; approved amounts are immutable (§4.6, §3.3).

---

## 5. Sign-off checklist

- [ ] Free-vs-Pro scope wording applied consistently across Privacy, Terms, Security, About, home FAQ and marketing (invariant 2; §2.4).
- [ ] No "no account anywhere" / "no server" / "no paid tier" claims remain (§2.4).
- [ ] App/approval no-ads/no-GTM/noindex stated and wired to route-specific headers + production checks (invariant 4; §9.8, §11.5).
- [ ] Subprocessor list complete; DPA template available (§8.8).
- [ ] Deletion copy discloses opaque Google subject retention (invariant 8; §8.7).
- [ ] Frankfurter attribution and reference-rate disclaimer in reports/CSV and app data-source note (invariant 7; §5.9).
- [ ] Dodo India merchant eligibility confirmed before launch (§2.6); legal review of GDPR/UK GDPR + India DPDP completed (§8.8).
