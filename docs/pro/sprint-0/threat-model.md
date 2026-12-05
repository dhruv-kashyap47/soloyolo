# SoloYolo Pro — Sprint 0 threat model

**Status:** Sprint 0 deliverable (planning). This is a living document: changing a mitigation means adding a decision entry to `TASKPRO.md` §16, not silently editing a locked decision.
**Source of truth:** `TASKPRO.md` rev 3. Primary references: §4.6, §5, §6.5, §6.8, §6.9, §7, §8, §13.
**Companion:** `tenant-isolation-tests.md` — the executable cross-tenant matrix that verifies the tenancy rows below.
**Scope:** the Pro Worker at `api.soloyolotools.com`, the `/app/` and `/approve/` shells, Turso, Tigris, Dodo, Frankfurter, the migration/admin path, and logs. The free site is in scope only for non-regression (§5).

---

## 1. Assets and trust boundaries

**Assets to protect**

| Asset | Why it matters |
|---|---|
| Google identity (`google_sub`, email, name, avatar) and opaque session token | Only authentication factor; a stolen session is full workspace access. |
| Workspace tenant data | Clients, engagements, allowance lines, periods, usage, versions, revision rounds, change requests, approval links/decisions, blockers, attachments, summaries. |
| Money state | Approved quantities/amounts, FX snapshots, subscription and entitlement state. Tampering changes what a freelancer can bill. |
| Approval tokens | Bearer credential for exactly one change request; no client account exists. |
| Tigris object keys and presigned URLs | Private bucket; presigned URL is a temporary bearer credential. |
| Logs, audits, product events | Operational data that must never become a secondary data leak. |

**Trust boundaries**

1. **Browser → Worker API** (`api.soloyolotools.com`): session cookie for app routes, `Authorization: Bearer <token>` for public approval routes. Both are attacker-controlled inputs.
2. **Client browser → Tigris**: presigned PUT/GET; the URL itself is a capability.
3. **Google → Worker** `/auth/google/callback`: authorization code and ID token.
4. **Dodo → Worker** `/webhooks/dodo`: signed payload over the public internet.
5. **Worker → Frankfurter**: outbound HTTP; only currency codes and dates may cross this boundary (§5.9, §8.7).
6. **CI/admin → Turso**: migration job and global manual FX override are the highest-privilege path (§6.6, §12.3).
7. **Worker → logs / Workers Logs**: observability sink, 30-day retention (§5.13, §8.9).

**Structural facts that shape the model**

- The app is on `soloyolotools.com` while the API is on `api.soloyolotools.com`; the session cookie is `Domain=.soloyolotools.com`, `Path=/` (§5.7). Any present or future subdomain is inside the cookie's trust domain, even though `SameSite=Lax` stops cross-site (not same-site) sending.
- `/approve/` is an unauthenticated static shell; the token lives in the URL fragment and is sent to the API in a header (§5.3, §7.10). It must never become a source of logs, Referer leakage, or analytics.
- Free pages and the app share one origin. A CSP or header relaxation made for the app can weaken the free site; header changes are route-scoped by design (§2.4, §11.5).

---

## 2. How to read the register

**STRIDE:** S = Spoofing, T = Tampering, R = Repudiation, I = Information disclosure, D = Denial of service, E = Elevation of privilege. An entry may carry more than one tag.

**Residual risk** is the exposure *after* the listed TASKPRO mitigations are implemented and verified — not the rating of the unmitigated threat.

- **Low** — deterministic control with an automated test; no meaningful bypass left.
- **Medium** — partially mitigated; relies on a provider, clock/timing, short TTL, or a human process. Monitor and keep the test.
- **High** — material exposure that needs explicit sign-off before launch, a documented limitation, or a Sprint 7 follow-up.

Every numbered row states all five required fields: threat, impact, mitigation (with TASKPRO citations), residual risk, verification. Verification names map to §13 layers and to test IDs in `tenant-isolation-tests.md`.

---

## 3. Threat register

### 3.1 Google OAuth and session cookies across subdomains

#### TM-01 — OAuth state/nonce/PKCE not enforced (S)
- **Threat:** An attacker starts an OAuth flow, gets a valid `state`/`code`, and tricks a victim into completing it (login CSRF), binding the victim's browser to the attacker's Google identity.
- **Impact:** Session confusion; the victim sees and edits attacker-controlled data, or the attacker captures a session for the victim's identity.
- **Mitigation:** Server-side authorization-code flow; verify `state`, `nonce`, issuer, audience, ID-token signature and expiry; PKCE (§5.7, §8.2, Sprint 2 task). Rate-limit start/callback (§7.17).
- **Residual risk:** **Low** if a maintained OIDC library is used and verification is not partially bypassed in the Worker spike.
- **Verification:** Unit tests for state/nonce helpers (§13.2, Sprint 0); integration callback with wrong/missing/replayed `state` rejected (§13.3); E2E mocked Google sign-in (§13.4).

#### TM-02 — Broad cookie domain crosses subdomains (I, S)
- **Threat:** `Domain=.soloyolotools.com` means the session cookie is sent to every subdomain and to the free site. A future subdomain with an XSS or a compromised asset could ride on the Pro session; `SameSite=Lax` does not isolate same-site origins.
- **Impact:** Full session theft / CSRF from a different subdomain; Pro data reachable without breaking `HttpOnly`.
- **Mitigation:** `HttpOnly`, `Secure`, `SameSite=Lax`, `Domain=.soloyolotools.com`, `Path=/` (§5.7); strict route-scoped CSP, no `unsafe-inline` (§3.2, §9.8, §13.5); no GTM/ads/consent scripts in `/app` or `/approve` (§5.3, §11.5); CORS allowlist limited to the app origin and preview origins (§12.2).
- **Residual risk:** **Medium**, accepted for launch. The domain is required because the app lives on the apex and the API on a subdomain; every new subdomain is now part of the auth boundary. Re-review before adding any third-party script or new subdomain.
- **Verification:** Assert all cookie attributes in integration/E2E (§13.3, §13.4); CSP network tests proving app pages call only the API/Tigris/Google redirect origins (§13.5); production header checks on free vs app routes (§11.5).

#### TM-03 — Session token leakage or storage in cleartext (I, S)
- **Threat:** Raw token placed in a URL, error message, log, or stored directly in `sessions`; replay from browser history, logs, or DB backup.
- **Impact:** Long-lived (30-day) account takeover.
- **Mitigation:** Opaque 256-bit token; store only SHA-256 `token_hash` (§5.7, §6.2); cookie only, never in a URL (§7.1 "no PII in URLs"); redact tokens/cookies in logs (§5.13, §8.9, §4 below).
- **Residual risk:** **Low** with an allowlisted log serializer; a one-off `console.log(request)` would break it.
- **Verification:** Log-redaction unit tests (§13.2/§13.5); grep/CI check for logging request objects or `Authorization`/`Cookie` headers; DB schema assertion that only `token_hash` exists.

#### TM-04 — Session fixation / no rotation (S)
- **Threat:** Pre-login session identifier reused after authentication; logout does not revoke server-side.
- **Impact:** Attacker who planted a session keeps access after the victim signs in.
- **Mitigation:** Rotate on login, revoke on logout, 30-day absolute expiry, `revoked_at` in `sessions` (§5.7, §6.2, §8.2).
- **Residual risk:** **Low**.
- **Verification:** Integration session revocation and expiry tests (§13.3); E2E logout clears cookie and server session (§13.4).

#### TM-05 — CSRF on state-changing endpoints (S, E)
- **Threat:** A malicious page issues authenticated writes (create CR, revoke link, delete, checkout) using the ambient cookie.
- **Impact:** Unauthorized mutations, including billing/workspace deletion.
- **Mitigation:** `Origin` allowlist on all mutations; double-submit CSRF token for billing and deletion (§5.7, §8.2); `SameSite=Lax` as defence in depth. Hosted checkout uses top-level navigation, not a form POST, preserving `form-action 'self'` (§5.8).
- **Residual risk:** **Medium** — `Origin` is absent on some non-browser clients and relies on correct middleware coverage; require it on every mutation route, not only sensitive ones.
- **Verification:** CSRF tests with missing/wrong `Origin` and missing/wrong token (§13.5, Sprint 2).

#### TM-06 — Auth endpoint abuse / trial farming (D, E)
- **Threat:** Automated signup/trial abuse, identity enumeration through callback errors, or rate-limit evasion.
- **Impact:** Cost abuse, noisy data, degraded sign-in; one-trial-per-user guarantee undermined.
- **Mitigation:** 10/min/IP on auth start/callback (§7.17); WAF rules on auth/public endpoints; optional Turnstile (§1.4); one trial per `google_sub` set once and never reset (§6.5, §6.10); generic callback errors.
- **Residual risk:** **Medium** — low-rate distributed abuse still possible; monitor auth failure spikes (§5.13).
- **Verification:** Rate-limit tests; trial-abuse E2E: new workspace → delete → recreate does not reset trial (§13.5, Sprint 5).

#### TM-07 — Client-supplied entitlement trusted (E)
- **Threat:** `isPro` flag or plan field in a request body/`/me` response is treated as authoritative; a read-only user writes data.
- **Impact:** Free access to paid features; trial expiry unenforced.
- **Mitigation:** Pure server-side entitlement resolver with fixed precedence; paid > grace > trial > read-only; never trust client flag (§5.8, §6.10, §8.6); read-only middleware on every write route including files and approval links (§5.8).
- **Residual risk:** **Low** when the resolver is centralised and unit-tested; **High** if any write route forgets the middleware.
- **Verification:** Entitlement matrix unit tests (§13.2); direct-API bypass tests for every write endpoint (§13.5); `RO` scenarios in `tenant-isolation-tests.md` §6.
- **Test IDs:** `T-GEN-RO-*`.

#### TM-08 — Deleted accounts re-identifiable through retained identifiers (I)
- **Threat:** Retained Google subject or billing references used for marketing/profiling, or disclosed inaccurately.
- **Impact:** Privacy-policy breach; trust damage.
- **Mitigation:** Keep only pseudonymous `google_sub`/keyed hash plus minimal billing references, solely for trial-fraud prevention and legal obligations; disclose in privacy policy (§6.10, §8.7, §8.8).
- **Residual risk:** **Low–Medium** — depends on legal copy being published and the retention being actually minimal.
- **Verification:** Account-deletion integration test (§13.3, §13.4 E2E 17); privacy copy review in Sprint 6.

#### TM-09 — Workspace ownership bypass (E, I)
- **Threat:** A second active workspace created for one user, or a workspace with no/duplicate owner row, used to confuse authorization.
- **Impact:** Entitlement/trial ambiguity; unclear ownership chain.
- **Mitigation:** Unique partial index on `workspaces.owner_user_id` where `deleted_at IS NULL`; exactly one `owner` row in `workspace_members`; checked server-side (§5.8, §6.2, §6.5, §8.2).
- **Residual risk:** **Low**.
- **Verification:** DB constraint integration test (§13.3, Sprint 1/2); one-workspace invariant in `tenant-isolation-tests.md` §5.

---

### 3.2 Workspace authorization and tenant isolation

#### TM-10 — IDOR on any tenant resource ID (I, E)
- **Threat:** An authenticated user substitutes another workspace's client, engagement, allowance, usage, version, revision, change request, link, blocker, or attachment ID.
- **Impact:** Cross-tenant read, edit, or delete — the critical risk in §15.
- **Mitigation:** `workspaceId` comes only from the authenticated session; repository functions require it (§5.4, §6.8); 404 for cross-tenant (§6.8, §7.16); opaque ULID/UUIDv7 IDs are *not* a security control (§6.1); audit billing/decision changes (§8.3).
- **Residual risk:** **Low only if the matrix covers every endpoint**. One missed route reopens the risk at **High**.
- **Verification:** Full cross-tenant matrix in `tenant-isolation-tests.md` §6 (`FR-read/update/delete` for every ID endpoint); §13.5 IDOR matrix; Sprint 1 repo-scope tests and Sprint 2+ API tests.

#### TM-11 — `workspace_id` smuggled in body/query (E, I)
- **Threat:** Client sends a `workspace_id` field that a handler trusts, overriding session scope.
- **Impact:** Direct tenant switch with a valid session.
- **Mitigation:** No route accepts `workspace_id` in the body (§6.8); Zod schemas with unknown-key stripping / strict mode on every request (§5.4, §7.1); scope derived from session in middleware.
- **Residual risk:** **Low** with strict schemas; a permissive `.passthrough()` would make it **High**.
- **Verification:** `BW` scenario for POST/PATCH endpoints in `tenant-isolation-tests.md` §6; validation unit tests (§13.2).

#### TM-12 — Cross-tenant leakage through lists, nested objects, summary, and exports (I)
- **Threat:** A list/detail/summary/CSV/print response includes another workspace's rows because a query forgot a `workspace_id` predicate or a cursor was reused across tenants.
- **Impact:** Bulk disclosure of client names, notes, amounts, or file names — larger than a single IDOR.
- **Mitigation:** All list and detail queries carry `workspace_id`; cursor pagination is scoped by workspace; summary/CSV/print built from scoped repositories (§5.4, §6.8, §7.14); public DTOs exclude internal IDs and other clients (§8.3, §7.10).
- **Residual risk:** **Medium** — needs explicit DTO field allowlists, not just query scoping.
- **Verification:** `LS` and `DH` scenarios per list/detail/export endpoint in `tenant-isolation-tests.md` §6; CSV/print field assertions (§13.2 CSV tests, §13.4 E2E 9).

#### TM-13 — Foreign child ID attached to an owned parent (E, T)
- **Threat:** A user creates usage with another workspace's `allowance_id`/`billing_period_id`, approves a foreign `change_request_id`, confirms a foreign `attachment_id`, or decides against a foreign link ID.
- **Impact:** Cross-tenant write into someone else's ledger, approval, or storage row; possible data corruption and false billing.
- **Mitigation:** Every FK validated for both existence and same-workspace membership, and for parent consistency (usage allowance/period on the same engagement) per §6.5 counting invariants; compound `WHERE workspace_id = ? AND id = ?` in repositories (§6.8).
- **Residual risk:** **Medium** — easy to validate the path parameter but forget nested IDs; the matrix must cover each body FK.
- **Verification:** `FC` scenarios in `tenant-isolation-tests.md` §6 (usage, version, revision, CR, link, attachment, period); §6.5 invariant checklist.

#### TM-14 — Existence oracle through status codes/timing (I)
- **Threat:** Cross-tenant access returns 403 or a different error/timing than a truly missing ID, letting an attacker enumerate valid IDs.
- **Impact:** Tenant/data existence disclosure, precursor to targeted attacks.
- **Mitigation:** Uniform 404 for not-found **and** cross-tenant; 403 reserved for entitlement/role failures (§6.8, §7.16); generic error envelope with `requestId` (§7.1).
- **Residual risk:** **Low–Medium** — timing side channel remains at the DB layer; do not add distinguishing work on the cross-tenant branch.
- **Verification:** Assert identical status and error shape for random ID vs foreign ID in every `FR` test; `tenant-isolation-tests.md` §4 case `FR`.

#### TM-15 — Read-only mode bypass on writes (E)
- **Threat:** Trial/paid expiry enforced in UI only; direct API writes continue.
- **Impact:** Unentitled use of paid features; billing integrity loss.
- **Mitigation:** Server-side entitlement resolver on every write, including files, approval links, blockers, versions, revisions (§5.8, §6.10, §8.6); export and deletion remain allowed in read-only (§6.10).
- **Residual risk:** **Low** with a global write middleware; **High** if routes opt out.
- **Verification:** `RO` scenarios for all write endpoints in `tenant-isolation-tests.md` §6; §13.5 entitlement-bypass tests.

#### TM-16 — Tenant actions not attributable (R)
- **Threat:** No record of who changed a decision, link, or billing state, so a cross-tenant incident cannot be reconstructed.
- **Impact:** Incident response and dispute resolution failure.
- **Mitigation:** `audit_events` with `workspace_id`, actor/actor_type, action, entity, redacted metadata, hashed IP (§6.2, §8.3); full approval lifecycle audited (§6.9).
- **Residual risk:** **Low**; verify metadata contains no token (§6.2).
- **Verification:** `AU` scenarios; audit assertions in §13.3 lifecycle tests; log/audit redaction tests.

---

### 3.3 Approval link tokens (expiry, revocation, reuse)

#### TM-17 — Token leakage via URL, history, Referer, logs, or analytics (I, S)
- **Threat:** A token placed in a query string or logged becomes a shareable credential; anyone with it can decide for that change request.
- **Impact:** Unauthorized approval/decline of billable work.
- **Mitigation:** 256-bit base64url token, shown once (§6.9); token in URL **fragment** on `/approve/` and in `Authorization: Bearer` to the API, never in query/URL (§5.3, §7.10); store only SHA-256 hash (§6.2); never log token, hash, or full approval URL (§6.9, §5.13, §4 below); `/approve/` is `noindex`, no ads, no GTM (§5.3, §8.4).
- **Residual risk:** **Medium** — the freelancer copies the link into third-party email/WhatsApp, outside our control; documented tradeoff (§5.10).
- **Verification:** E2E link inspection (no query token), CSP/Referer and network tests (§13.5), log scan for token patterns, §7.10 DTO allowlist test (`DH`).

#### TM-18 — Token guessing / brute force (S, D)
- **Threat:** Repeated random or harvested tokens tried against public approval endpoints.
- **Impact:** Eventual hit is computationally infeasible with 256 bits, but attempts can flood logs/DB.
- **Mitigation:** 256-bit entropy (§6.9); read 60/min/IP and decision 10/min/IP (§7.17); rate-limited view audit events; lock after repeated invalid attempts; WAF rules (§8.4, §7.17).
- **Residual risk:** **Low** for guessing, **Medium** for distributed flood.
- **Verification:** Rate-limit tests (§13.5); token state-machine unit tests (§13.2).

#### TM-19 — Expired/revoked/consumed link still returns data or decides (I, E)
- **Threat:** A link past `expires_at`, revoked, or already consumed is used to read the change request or submit a second decision.
- **Impact:** Decision after revocation; disclosure to a party whose access was withdrawn.
- **Mitigation:** Daily expiry sweep plus lazy `expires_at` check on every read/decision (§5.11, §6.9); expired/revoked without decision return 410 generic "This link is no longer active" with **no** change-request data (§7.10, §6.9); only `active` links decide; consumed link may return a read-only decision summary; revocation of a consumed link returns 409 (§6.9).
- **Residual risk:** **Low–Medium** — cron lag is covered by the lazy check; clock skew is the remaining edge.
- **Verification:** Token tests: wrong, expired, revoked, reused, cross-workspace (§13.5); E2E regenerate → old link fails, new link works (§13.4 steps 7, 12); `TK` scenarios in `tenant-isolation-tests.md` §6.10.

#### TM-20 — Regeneration leaves two active links / revocation race (E, S)
- **Threat:** Concurrent create/regenerate requests produce multiple active links, or the old link survives regeneration and can still decide.
- **Impact:** Two parties hold a valid decision credential; `pending` state and audit history diverge.
- **Mitigation:** Partial unique index `(change_request_id) WHERE status='active'` (§6.2, §6.4); revoke old link and create new one in a batch transaction; old token returns 410 immediately; idempotent create while an active link exists, explicit `rotate: true` to regenerate (§6.9, §7.18).
- **Residual risk:** **Low** with the DB constraint as the final arbiter.
- **Verification:** DB constraint integration test (§13.3); regenerate integration/E2E tests (§13.4 step 7); §6.9 lifecycle unit tests (§13.2).

#### TM-21 — Token or hash written to audit/log metadata (I)
- **Threat:** `metadata_json` in `audit_events` or a structured log includes the raw token, hash, or full approval URL.
- **Impact:** Persistent credential leak in a 30-day log/audit store.
- **Mitigation:** `metadata_json` is redacted and never contains a token (§6.2); explicit "never log raw token, token hash, or full approval URL" rule (§6.9); allowlisted log fields (§5.13, §4 below).
- **Residual risk:** **Low** if metadata construction is centralised.
- **Verification:** Log/audit redaction unit tests; scan audit rows from a full link lifecycle for token/hash substrings.

#### TM-22 — Decision replay / immutable-amount bypass (T, R, E)
- **Threat:** Same token submits a conflicting decision, or an approved quantity/amount is edited later; approval history rewritten.
- **Impact:** Billable amount changed after client sign-off; repudiation of the agreement.
- **Mitigation:** One immutable decision per change request with unique constraint (§6.2, §6.5); same decision retry 200, conflicting 409 (§6.9, §7.18); approved amount fixed at approval (§4.6); terminal states require a new change request (§6.9, D-31).
- **Residual risk:** **Low**.
- **Verification:** Decision immutability and conflicting-decision tests (§13.5); approved-amount immutability integration test (§13.3).

#### TM-23 — Public DTO over-shares tenant data (I)
- **Threat:** `/public/approvals` response includes `workspace_id`, internal IDs, other clients, owner notes, or a token.
- **Impact:** Unauthenticated disclosure triggered by a single link.
- **Mitigation:** Response allowlist: client display name, engagement name, CR title/description, quantity, unit, amount/currency, `expires_at`, link status, decision status only (§7.10); public queries scoped by token hash only (§6.8).
- **Residual risk:** **Low–Medium** — depends on a hand-maintained DTO; add a field allowlist test.
- **Verification:** `DH` test for `P-01` in `tenant-isolation-tests.md` §6.10; §13.5 security tests.

#### TM-24 — View-audit flood (D)
- **Threat:** Repeated link reads write an `approval_link.viewed` event each time.
- **Impact:** Audit table growth, DB write amplification, noise.
- **Mitigation:** Rate-limited view events (§6.9); read 60/min/IP (§7.17); no token in the event.
- **Residual risk:** **Medium** — per-IP limits are evade-able; monitor.
- **Verification:** Rate-limit test; audit-count assertion after N views.

#### TM-25 — Token from another workspace used against public API (I, E)
- **Threat:** A token belonging to workspace B is presented by a user authenticated as workspace A; the public endpoint must not join it to A's session data.
- **Impact:** Cross-tenant data bleed through the unauthenticated surface.
- **Mitigation:** Public endpoints are separate and token-scoped; they ignore sessions and look up by `token_hash` only (§5.4, §6.8); return only the minimal DTO (§7.10). This is the deliberate exception to session workspace scoping.
- **Residual risk:** **Low**.
- **Verification:** `PT` scenario in `tenant-isolation-tests.md` §6.10: token B + session A returns only B's public payload, never A's workspace data; `cross-workspace` token test in §13.5.

#### TM-26 — Expiry sweep failure leaves stale `pending` (T, R)
- **Threat:** Cron job fails; expired links remain `active` and change requests remain `pending` indefinitely.
- **Impact:** Misleading UI, decisions accepted after the intended window (if lazy check also fails).
- **Mitigation:** Lazy expiry on every read/decision (§6.9); daily sweep marks links `expired` and returns undecided CRs to `draft` (§5.11); alert on job failure (§5.13).
- **Residual risk:** **Low–Medium** — monitor the cron.
- **Verification:** Integration test with a fake clock crossing `expires_at`; job-failure alert check (§13.3).

---

### 3.4 File uploads via presigned URLs

#### TM-27 — Presigned PUT minted for an arbitrary/foreign object key (E, I)
- **Threat:** Client supplies or tampers with `object_key` to upload into another workspace's prefix or overwrite a known object.
- **Impact:** Cross-tenant file planting/overwrite; potential content substitution for an attachment.
- **Mitigation:** API generates `ws/<workspaceId>/<random>` keys; client never supplies a key (§5.6, §6.2); random object keys with workspace prefix (§8.5); pending attachment row created server-side (§5.6).
- **Residual risk:** **Low**.
- **Verification:** Presign tests with tampered key/body/fields; `SU` scenario in `tenant-isolation-tests.md` §6.12; §13.3 file presign/confirm/delete tests.

#### TM-28 — Leaked presigned GET / public bucket (I)
- **Threat:** A presigned GET URL is forwarded, or the private bucket is accidentally made public; object keys guessed.
- **Impact:** Unauthorized access to proof PDFs/images, which may contain client data.
- **Mitigation:** Private bucket, no public objects (§5.6, §8.5); short-expiry presigned GET; custom domain `files.soloyolotools.com`; download endpoint re-checks the attachment row's `workspace_id` before signing (§7.12); random keys.
- **Residual risk:** **Medium** — the URL is a bearer capability while valid; TTL and private bucket are the only controls.
- **Verification:** `F-03` foreign-attachment download → 404; expired URL rejected; bucket policy assertion (no public read); §13.5 file abuse tests.

#### TM-29 — Malicious file type, polyglot, oversize, quota bypass (T, D)
- **Threat:** SVG/HTML/executable/archive upload, content-type spoofing, or exceeding 10 MB/file and 50 MB/workspace.
- **Impact:** Stored XSS if rendered inline, malware distribution, storage-cost abuse. Files are download-only with `attachment`, which limits but does not eliminate risk.
- **Mitigation:** Allowlist PDF/PNG/JPEG/WebP; no SVG, HTML, executables, archives (§5.6, §8.5); HEAD verify object size/type at confirm; 10 MB/file, 50 MB/workspace quota enforced transactionally, max 5 attachments per CR (§5.6); `Content-Disposition: attachment` + `nosniff` on download (§5.6, §8.5); **no virus scanning at launch — documented limitation** (§5.6, §8.5).
- **Residual risk:** **High** for untrusted content; accepted for launch because files are private, download-only, type-restricted, and not publicly distributed. Revisit before any untrusted public file distribution or Sprint 7 expanded types.
- **Verification:** Upload abuse tests: wrong type, oversized, SVG/HTML, path traversal, quota exceeded (§13.5); confirm-time HEAD verification test; limitation documented in `SECURITY.md` (§5.6).

#### TM-30 — Confirm without upload / cross-workspace object (T, E)
- **Threat:** Client confirms a `pending` row before uploading, or confirms another workspace's attachment ID.
- **Impact:** Fake "ready" attachments pointing at missing or foreign objects; broken exports and possible disclosure.
- **Mitigation:** Pending row created by API; confirm checks workspace scope and `pending` status, HEADs the *expected* key, verifies size/type/checksum (§5.6, §6.2, §8.5); orphan cleanup weekly (§5.6, §5.11).
- **Residual risk:** **Medium** — depends on rigorous confirm-time verification.
- **Verification:** `F-02` foreign-ID → 404; confirm before upload → 4xx; wrong size/type → 4xx (§13.3, §13.5).

#### TM-31 — Orphaned pending uploads / storage exhaustion (D)
- **Threat:** Abandoned presigned uploads leave pending rows and objects; workspace quota drifts.
- **Impact:** Storage growth, inaccurate `storage_used_bytes`.
- **Mitigation:** Weekly orphan cleanup; `storage_used_bytes` maintained on confirm/delete and reconciled by cleanup (§5.6, §6.2, §5.11).
- **Residual risk:** **Medium** — cleanup job reliability.
- **Verification:** Orphan-cleanup integration test; quota reconciliation assertion (§13.3).

#### TM-32 — Filename PII / path traversal in logs and paths (I, T)
- **Threat:** A filename containing client names or `../` reaches logs, CSV, or a storage path.
- **Impact:** PII in logs; path confusion.
- **Mitigation:** Sanitized `filename` and sanitized `source_filename` (§6.2, §8.9); object keys are server-generated random, never derived from filename (§5.6); no file names in logs (§5.13).
- **Residual risk:** **Low**.
- **Verification:** XSS/path-traversal payload in filename test (§13.5); log scan for filename substring.

#### TM-33 — Deletion leaves objects behind (I, R)
- **Threat:** Workspace/account deletion removes rows but not Tigris objects; stale presigned URLs still work until TTL.
- **Impact:** Data retained after promised deletion; privacy breach.
- **Mitigation:** Delete objects on engagement/workspace deletion (§5.6); hard-delete tenant rows on account deletion (§6.1, §6.5); backups expire in 7 days (§8.10).
- **Residual risk:** **Medium** — TTL of already-issued presigned URLs cannot be revoked; document.
- **Verification:** Deletion integration test asserting both row and object removed (§13.3, §13.4 E2E 17).

---

### 3.5 Dodo webhooks

#### TM-34 — Forged webhook grants Pro (S, E)
- **Threat:** Attacker POSTs a fake `subscription.active` to `/webhooks/dodo`.
- **Impact:** Free permanent Pro access; entitlement bypass.
- **Mitigation:** Verify signature with Dodo SDK `unwrap` and the **raw** body; webhook secret via `wrangler secret put` (§5.8, §8.6, §12.3); never trust client-supplied plan/price; server-side entitlement on every paid feature (§8.6).
- **Residual risk:** **Low** if the Sprint 0 Worker spike confirms correct raw-body verification with the current SDK.
- **Verification:** Invalid signature → reject with no state change; stale timestamp replay rejection (§13.3, §13.5); Sprint 0 Dodo webhook spike.

#### TM-35 — Webhook replay / out-of-order events (T, E)
- **Threat:** Replayed old `subscription.active`, or late `cancelled` arriving after `renewed`, flips entitlement incorrectly.
- **Impact:** Wrong access state; duplicate billing state changes.
- **Mitigation:** Idempotency by `webhook-id` with unique `webhook_events.event_id` (§5.8, §6.2, §7.18); store `last_webhook_at`; state machine driven by authoritative provider state, not event arrival order; reconciliation job (§8.6, §12.6).
- **Residual risk:** **Medium** — ordering semantics depend on Dodo's actual behaviour; confirm in Sprint 0/5 with test subscriptions.
- **Verification:** Replay test (§13.3, §13.5); entitlement transitions across event sequence (§13.3); webhook reconciliation runbook (§12.6).

#### TM-36 — Payload redirects entitlement to another workspace (T, E)
- **Threat:** Event payload includes a workspace/user identifier that a handler trusts to decide which workspace to entitles.
- **Impact:** Attacker with a valid event (or a misconfigured payload) grants Pro to the wrong tenant.
- **Mitigation:** Resolve workspace from server-side mapping of `provider_subscription_id` / `provider_customer_id` (§6.2 `subscriptions`); never accept `workspace_id` from the webhook payload as an authorization input (§6.8); signature covers the payload.
- **Residual risk:** **Low–Medium** — mapping must be unique and validated; add `WH` test.
- **Verification:** `T-BL-03-*` cases in `tenant-isolation-tests.md` §6.13: payload with foreign `workspace_id` is ignored; subscription maps only to its owning workspace.

#### TM-37 — Webhook flood (D)
- **Threat:** High-volume or retry-storm webhook traffic exhausts Worker/DB capacity.
- **Impact:** API degradation; delayed legitimate billing updates.
- **Mitigation:** Provider retry-safe handling; no aggressive rate limit on webhooks (§7.17); unique `event_id` short-circuits duplicates; basic WAF protection; DB counters (§7.17).
- **Residual risk:** **Medium**.
- **Verification:** Duplicate/flood test with repeated event IDs; 5xx alert (§5.13).

#### TM-38 — PII in webhook payload storage/logs (I)
- **Threat:** Raw Dodo payload (email, name, billing details) stored in `webhook_events.payload_json` or logged on failure.
- **Impact:** PII retention beyond policy; log leak.
- **Mitigation:** `payload_json` redacted if needed (§6.2); no PII in logs (§5.13, §8.9, §4 below); 30-day log retention (§8.9); retain only minimal billing references for legal obligations (§8.7).
- **Residual risk:** **Medium** — requires an explicit redaction allowlist, not ad-hoc filtering.
- **Verification:** Payload-redaction unit test; `WH` failure-path log scan; DB row inspection after test event.

#### TM-39 — Entitlement resolution error (trial reset / paid not winning) (E, T)
- **Threat:** Trial reset via workspace deletion, or a trial outranking a paid subscription.
- **Impact:** Revenue loss and inconsistent access.
- **Mitigation:** Trial on `users`, set once, never reset (§6.10); paid subscription always outranks trial; pure resolver with fixed precedence and unit tests (§5.8, §13.2); grace period and read-only ordering (§6.10).
- **Residual risk:** **Low**.
- **Verification:** Entitlement matrix tests; trial→paid→cancel→expire E2E (§13.4 steps 14–16, §13.9 gate).

#### TM-40 — Billing changes unaudited (R)
- **Threat:** Subscription/plan changes cannot be traced during a dispute.
- **Impact:** No evidence trail for refunds or unauthorized upgrades.
- **Mitigation:** Audit every billing change (§8.3); `webhook_events` with `event_type`, `signature_verified`, `attempts`, `last_error` (§6.2).
- **Residual risk:** **Low**.
- **Verification:** Audit assertions in webhook integration tests (§13.3); reconciliation runbook (§12.6).

---

### 3.6 Frankfurter FX job

#### TM-41 — Bad/manipulated rate changes billable amounts (T, I)
- **Threat:** Incorrect, stale, or attacker-influenced FX data produces wrong base-currency equivalents.
- **Impact:** Wrong reported totals; disputes. Frankfurter is reference/mid rates, not live quotes and not tax/accounting compliant (§5.9, §15).
- **Mitigation:** Daily job only; cache in `fx_rates` with `as_of_date`, `rate`, `providers_json` from `expand=providers`, `fetched_at` (§5.9, §6.7); snapshot at approval/period close; manual override for a currency/date (§6.7); base-per-quote direction normalized (§6.7); reports show original + base and attribute Frankfurter (§5.9).
- **Residual risk:** **Medium** — third-party data integrity and no SLA are out of our control; mitigated by attribution, snapshot, and override.
- **Verification:** FX parsing/direction/rounding/stale/override unit tests (§13.2); Sprint 0 Frankfurter spike confirming pairs, `expand=providers`, and direction (§14 Sprint 0).

#### TM-42 — Personal/workspace data sent to Frankfurter (I)
- **Threat:** Job sends client names, amounts, workspace IDs, or tokens in the request URL/body.
- **Impact:** Third-party disclosure; privacy-policy violation.
- **Mitigation:** Only currency codes and dates are sent (§5.9, §8.7); no credentials (public API, no key) (§5.9).
- **Residual risk:** **Low**.
- **Verification:** Outbound-request assertion in FX test/spike: query contains only `base`, `quotes`, and date; no other headers with identifiers (§13.2).

#### TM-43 — Frankfurter outage causes API latency/errors (D)
- **Threat:** No SLA; a per-request fetch would put an external dependency on the hot path.
- **Impact:** p95 > 500 ms, 5xx, or read-only behaviour during an outage.
- **Mitigation:** Fetch only in the daily cron; API reads cached `fx_rates` (§5.9, §6.7, §13.7); last-known rate + stale flag on failure, never invent a rate; global manual override; alert on stale > 48 h (§5.13).
- **Residual risk:** **Medium** — extended outage yields stale rates, visibly flagged; free site unaffected.
- **Verification:** "no external call on normal request" integration test; failure-fallback test with stale flag (§13.3); alert check.

#### TM-44 — Unauthorized/unaudited manual FX override (E, T)
- **Threat:** A global manual rate is introduced through a public route or without an audit trail, altering reported amounts.
- **Impact:** Silent manipulation of billable totals.
- **Mitigation:** Manual override is an internal/admin operation (CI/DB path), not an app API; `fx_rates.source='manual'` wins for the day and is distinguished in reports (§6.7, §6.2); no admin API route at launch (§6.6, §12.2).
- **Residual risk:** **Medium** — keep the override path out of the public route inventory and require review/audit.
- **Verification:** Route inventory check (`T-GEN-NO-ADMIN-ROUTE`); manual-override audit test; CSV shows `fx_source` (§6.7).

#### TM-45 — External fetch confused with browser CSP (T)
- **Threat:** A developer adds Frankfurter to the app's `connect-src`, relaxing CSP unnecessarily.
- **Impact:** Weaker CSP; unnecessary third-party exposure in the browser.
- **Mitigation:** FX is fetched server-side by the Worker; app CSP allows only API/Tigris/Google redirect (§5.9, §9.8, §11.5); no `unsafe-inline` (§3.2).
- **Residual risk:** **Low**.
- **Verification:** CSP network tests from app pages (§13.5); route-specific `_headers` checks (§14 Sprint 6).

#### TM-46 — Rate direction inverted in storage (T)
- **Threat:** Frankfurter's `base`/`quotes` direction stored as the inverse; `fx_rate_to_base` semantically broken.
- **Impact:** Every converted amount wrong by a square of the rate.
- **Mitigation:** `fx_rate_to_base` = base units per 1 quote unit; normalize direction with decimal division before storing (§5.9, §6.7); unit tests with known pairs (§13.2).
- **Residual risk:** **Low**.
- **Verification:** FX direction/inversion tests incl. INR/AED pairs (§13.2, Sprint 0 spike).

---

### 3.7 Admin and migrations

#### TM-47 — Auto-migration from a request handler (E, T)
- **Threat:** Migrations run on Worker startup or inside a request, so any request can trigger schema changes.
- **Impact:** Unauthenticated schema manipulation, downtime, data loss.
- **Mitigation:** `drizzle-kit generate` → PR review → CI migration job with `TURSO_MIGRATION_*` secrets; `__migrations` journal; **never auto-migrate in a request handler** (§5.5, §6.6, §12.2).
- **Residual risk:** **Low**.
- **Verification:** CI migration dry-run (§12.2, §13.3); code check that no request path calls a migration runner.

#### TM-48 — Secrets in repo or `PUBLIC_*` (I, E)
- **Threat:** Turso/Google/Dodo/Tigris secrets exposed through client bundles, logs, or Git history.
- **Impact:** Full DB, storage, or payment compromise.
- **Mitigation:** All worker secrets via `wrangler secret put`; never in `PUBLIC_*` or the repo; least-privilege Cloudflare deploy token (§12.3); secret scan and dependency audit for worker too (§12.2).
- **Residual risk:** **Low**.
- **Verification:** Secret scan CI (§12.2, §13.8); bundle inspection for secret values.

#### TM-49 — Destructive/failed migration (T, D)
- **Threat:** A reviewed-but-wrong migration drops or rewrites tenant data; no rollback path.
- **Impact:** Irreversible data loss; launch-blocking.
- **Mitigation:** Backup before production migration (§6.6); migration review in PR; journal table; nightly backup with 7-day retention, restore drill before launch, RPO 24 h / RTO 4 h (§8.10, §12.5); rollback plan (§12.6).
- **Residual risk:** **Medium** — backup/restore is the last line of defence and must be exercised, not assumed.
- **Verification:** Migration up/down on fresh DB (§13.3); restore drill (§13.9 gate); rollback rehearsal (§12.6).

#### TM-50 — Admin capability exposed as a normal API (E)
- **Threat:** An "admin" or override route is reachable with an ordinary workspace session.
- **Impact:** Cross-tenant manipulation, fake entitlement, rate edits.
- **Mitigation:** No admin role or admin API at launch (§1.6, §6.6); manual FX override and webhook reconciliation are CI/operator paths, not app routes; every `/api/v1` route is either session-scoped, token-scoped, signature-verified, or public health.
- **Residual risk:** **Medium** — must be re-reviewed if any admin route is added in Sprint 7; then require separate authentication and audit.
- **Verification:** `T-GEN-NO-ADMIN-ROUTE` route inventory test in `tenant-isolation-tests.md` §7; review of route list against §7.

#### TM-51 — Migration runs concurrently with production traffic (D, T)
- **Threat:** Schema change applied while requests are in flight.
- **Impact:** 5xx, partial writes.
- **Mitigation:** Run migration in the deploy step before routing traffic; rollback plan (§12.2, §12.6); health check post-deploy (§12.2).
- **Residual risk:** **Low**.
- **Verification:** Deploy-runbook review; post-deploy smoke (health, auth start, public approval 404, free page 200) (§12.2).

#### TM-52 — Operator actions unaudited (R)
- **Threat:** Secret rotation, session revocation, migration, or manual override leaves no trace.
- **Impact:** Incident forensics impossible.
- **Mitigation:** CI logs, `__migrations` journal, runbook steps for "revoke all sessions", "rotate secrets", "reconcile Dodo webhooks" (§12.6); audit_events for in-app state changes (§6.2).
- **Residual risk:** **Low–Medium** — CI logs are the audit store for operator actions.
- **Verification:** Runbook drill; check CI logs retained with request IDs (§5.13).

---

### 3.8 Logs and observability

#### TM-53 — PII in structured logs (I)
- **Threat:** Emails, names, client notes, amounts, file names, tokens, or document contents are logged through ad-hoc `console.log` or error interpolation.
- **Impact:** Secondary data leak, privacy-policy breach, credential exposure.
- **Mitigation:** Allowlisted structured fields only — requestId, route, method, status, duration, workspace **hash**, error code (§5.13, §8.9); explicit no-PII rules in §4; 30-day retention (§8.9).
- **Residual risk:** **Medium** — a single un-reviewed log statement reintroduces the risk; needs both a serializer and tests.
- **Verification:** Log-redaction unit tests (§13.2); E2E log scan for PII/token patterns after a full workflow (§13.5, Sprint 1 acceptance "logs contain no PII").

#### TM-54 — Raw workspace/user IDs in logs enable correlation (I)
- **Threat:** Logging raw `workspace_id`, `user_id`, or `google_sub` lets an operator re-identify tenants.
- **Impact:** Privacy boundary erosion even without names.
- **Mitigation:** Log a hashed workspace ID only (§5.13); no raw IDs in log fields; IP stored as `ip_hash`, user agent truncated (§6.2, §8.9).
- **Residual risk:** **Low–Medium** — salt/key management for the hash must be defined; use a keyed hash, not plain SHA-256 of a guessable ID.
- **Verification:** Log-schema test asserting no raw UUID/ULID pattern; keyed-hash helper unit test.

#### TM-55 — Missing logs for security-relevant failures (R, D)
- **Threat:** Auth failures, webhook failures, 5xx, rate-limit spikes, and FX staleness are invisible.
- **Impact:** Breach or outage goes unnoticed; alerts cannot fire.
- **Mitigation:** Alerts on 5xx rate, auth/webhook failures, FX refresh failure / stale > 48 h (§5.13); rate-limit spike monitoring (§8.9); request ID in every response/error (§7.1).
- **Residual risk:** **Low**.
- **Verification:** Alert configuration check; simulate a 5xx/auth failure and confirm alert (§13.9 "monitoring/alerts live").

#### TM-56 — Log volume from attacks/errors (D)
- **Threat:** Flooded error paths consume log/DB budget and hide real signals.
- **Impact:** Observability blind spot and cost.
- **Mitigation:** Rate limits on auth/public/API (§7.17); no request bodies in logs; 30-day retention (§8.9).
- **Residual risk:** **Medium** — monitor volume and costs.
- **Verification:** Load/rate-limit test; log-volume check under simulated abuse.

---

## 4. Normative no-PII-in-logs rules

These rules are binding for Sprint 1's structured logger and for every later handler. They implement §3.2, §5.13, §6.2, §6.9, §8.9.

**Allowlist — the only fields a log line may contain**

`requestId`, route **template** (e.g. `/clients/:id`, never the raw URL), method, status, `duration_ms`, error code, hashed workspace ID (keyed hash), entitlement bucket (coarse: `pro`/`trial`/`read_only`), webhook event **type** and `event_id`, and FX currency pair + date. Nothing else is logged by default.

**Denylist — never in logs, audit metadata, error envelopes, or analytics**

- Emails, names, avatars, `google_sub`, or any Google ID/access/ID token.
- Session tokens, `token_hash`, cookies, `Authorization` headers, CSRF tokens.
- Approval raw tokens, token hashes, or full approval URLs (including fragments).
- Client names, company, email, notes; engagement names; change-request titles/descriptions; usage notes; version labels/filenames.
- Any amount, quantity, currency tied to a tenant, or document content; FX rates tied to a workspace.
- File names, object keys, or file contents.
- Raw IP addresses, raw user agents, raw workspace/user IDs, query strings, or request bodies.
- `audit_events.metadata_json` containing any of the above (§6.2).

**Enforcement rules**

1. Build log records through one allowlisted serializer. No `console.log(req)`, no template strings containing bodies/errors from user input.
2. Error envelopes expose `code`, `message` (generic), `requestId`, optional non-PII `details`; 500s never expose internals (§7.1, §7.16).
3. Use keyed hashing for workspace/IP identifiers; do not log plain SHA-256 of guessable IDs as if anonymous (§5.13, §6.2).
4. Redact webhook payload before storing in `webhook_events.payload_json`; redact before logging failures (§6.2).
5. Retain logs 30 days, backups 7 days (§8.9, §8.10).
6. Product events use fixed event names and PII-free props; send no client names, notes, amounts, file names, or document contents (§1.5, §6.2).
7. Frankfurter receives only currency codes and dates (§5.9, §8.7).
8. Tests: redaction unit tests + E2E log scan are CI gates; Sprint 1 acceptance requires "logs contain no PII" (§14 Sprint 1).

---

## 5. Free-site non-regression

The free site is the trust and SEO engine. A Pro change must not damage it (§1.3, §2.4, §3.1, §9.7, §11.5, §13.8, §18).

| Threat | Impact | Mitigation (TASKPRO) | Residual risk | Verification |
|---|---|---|---|---|
| GTM/ads/consent banner leaks into `/app` or `/approve` | Ad scripts on a paid/approval page; CSP relaxation; privacy violation | No GTM/ads/consent in app or approval shells (§5.3, §9.2, §11.5, D-13) | Low | Network/E2E assertions that app/approval pages load no ad/GTM origins; CSP tests (§13.5) |
| `noindex` leaks onto free pages, or app URLs enter the sitemap | SEO loss on 39 canonical routes | Route-specific `_headers` with `X-Robots-Tag: noindex` for app/approval; exclude from sitemap; keep free URLs canonical (§2.4, §9.8, §11.5) | Low | Sitemap diff + header checks; updated production build checks (§9.8, §13.8) |
| "No account anywhere / no server" copy persists | Trust damage; false privacy claim | Scope copy precisely: free tools local-only and account-free; Pro opt-in cloud workspace (§1.3, §2.4, §8.8, §18) | Low–Medium | Legal/privacy/SECURITY.md review in Sprint 6 (§8.8) |
| Free tool code path or localStorage behaviour changed | Broken calculators/generators; data loss | Do not change free tool code paths, formulas, URLs, or local-only storage; add only approved nav/CTAs (§3.1, §9.7, §11.5) | Low | Existing 676 unit tests + E2E regression green; E2E adapted only for deliberate route/GTM/noindex changes (§13.8) |
| CSP or CORS relaxed globally for the API | Weaker protection on free pages; cross-origin data exposure | Route-specific CSP and `_headers`; no `unsafe-inline`; CORS limited to app origin and preview origins; no unapproved third parties (§5.13, §9.8, §11.5, §12.2) | Low | Production header checks on free vs app routes; "no unapproved third party" tests (§11.5, §13.5) |
| API origin called from free pages | Session/API surface exposed where accounts are not needed | App shell fetch wrapper only; network E2E allows API origin only from app pages (§5.3, §11.5) | Low | Network E2E allowlist test (§11.5) |
| Broad session cookie sent to free pages | Session material present on anonymous pages | Cookie is `HttpOnly`/`Secure`/`SameSite=Lax`; free pages run no script that reads it; no ads/GTM there unless consented | Medium — same root cause as TM-02; re-review if free pages add first-party JS touching cookies | Cookie attribute test + free-page network audit |
| CI assumptions break (one GTM tag per page, no noindex) | Red builds or, worse, checks disabled wholesale | Update production checks deliberately per route class (§2.4, §9.8, §11.5) | Low | CI green with adapted checks; no blanket suppression (§13.8) |

**Free-site exit condition (reuse §13.8/§13.9):** all existing URLs, formulas, content, ads, consent, and local-only behaviour unchanged except approved Pro CTAs; free-page tests green; sitemap still contains free pages and excludes app/approval.

---

## 6. Residual risk acceptance and open Sprint 0 checks

**Accepted residual risks (sign-off at launch gate, §13.9)**

- **TM-02** Medium — shared cookie domain across subdomains; no new subdomain or third-party script without re-review.
- **TM-05** Medium — CSRF relies on `Origin` coverage across all mutations.
- **TM-17** Medium — links are shared by the user through untrusted channels.
- **TM-29** **High** — no virus scanning; mitigated by private bucket, allowlisted types, download-only delivery, quotas; must be documented in `SECURITY.md`.
- **TM-28 / TM-30 / TM-31 / TM-33** Medium — presigned-URL TTL, confirm verification, orphan cleanup, and deletion of already-signed URLs.
- **TM-35 / TM-38** Medium — Dodo event ordering and payload redaction; confirm with test subscriptions.
- **TM-41 / TM-43 / TM-44** Medium — Frankfurter has no SLA; cache, stale flag, manual override, attribution, and admin-only override are the controls.
- **TM-49 / TM-50** Medium — migration/restore discipline and no admin API.
- **TM-53 / TM-54 / TM-56** Medium — log hygiene is enforced by tests, not by type system.
- **TM-08** Low–Medium — retained pseudonymous identifier must be disclosed.

**Sprint 0 checks that can change this model** (§2.6, §14, §17):

1. Dodo raw-body signature verification works on Workers (TM-34/TM-35).
2. Tigris presigned PUT/GET and custom-domain behaviour on Workers (TM-27–TM-30).
3. Google OAuth callback + session cookie behaviour across `soloyolotools.com` / `api.soloyolotools.com` (TM-01–TM-05).
4. Frankfurter pairs (INR/AED), `expand=providers`, rate direction, caching, and fallback (TM-41–TM-46).
5. Route-specific CSP for `/app` and `/approve` confirmed (TM-02, TM-45, §5).
6. Dodo India merchant eligibility and fee schedule (§17; business risk, not a security control).

If any check fails, record a new decision in `TASKPRO.md` §16 and update the affected row here rather than changing the implementation silently.

---

## 7. Verification index

| Layer | TASKPRO | Where used in this model |
|---|---|---|
| Unit (pure logic) | §13.2 | Token/state helpers, entitlement resolver, ledger/no-double-counting, FX direction/rounding/stale, CSV, validation. |
| Integration (local libSQL, mocked providers) | §13.3 | Repo workspace scoping, DB constraints, webhooks, approval lifecycle, presign/confirm/delete, idempotency, migration. |
| E2E (browser) | §13.4 | Sign-in/onboarding, link regenerate/expire, mobile approval, trial→paid→expire, export/delete. |
| Security | §13.5 | IDOR matrix, token cases, CSRF, XSS, file abuse, webhook forgery/replay, rate limits, CSP, entitlement bypass, trial abuse. |
| Regression | §13.8 | Free-site suite, sitemap, ads/consent, secret scan. |
| Tenant matrix | companion file | `tenant-isolation-tests.md` §5–§7 — every §7 endpoint, with stable test IDs `T-*`. |

**Relationship to billing invariants (§4.6, §6.5):** tenant isolation is a precondition for the money invariants. A cross-tenant `allowance_id` or `billing_period_id` would corrupt per-allowance totals and coverage, so the `FC` cases in the matrix are part of the no-double-counting test story, not only a privacy check.
