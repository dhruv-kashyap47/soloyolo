# SoloYolo Pro — tenant-isolation test matrix

**Status:** Sprint 0 deliverable (test plan); implement alongside Sprint 1's repository layer and extend each sprint as endpoints land.
**Source of truth:** `TASKPRO.md` rev 3 — §6.5 (invariants), §6.8 (tenant isolation), §6.9 (approval lifecycle), §7 (every endpoint), §8.3, §13.3–§13.5, §14.
**Companion:** `threat-model.md` — rows TM-09…TM-16, TM-25, TM-27…TM-30, TM-36 are verified here.
**Rule:** a cross-tenant attempt is a **404**, never a 403. 403 is reserved for entitlement/role failures (§7.16).

---

## 1. Purpose and coverage

This matrix is the executable counterpart to "no cross-workspace data is reachable by ID guessing" (§3.4) and "Cross-tenant tests enumerate every endpoint" (§6.8). It lists all 62 endpoints in §7.2–§7.15, assigns a stable test ID to each, and states exactly what a foreign tenant must not be able to read, update, or delete.

**Coverage rule (exit gate):** every row below has at least one `FR` (foreign resource ID) test where an ID exists in the path or body, at least one `BW` (workspace_id in body/query) test where the endpoint accepts a body/query, and the specific extra cases named in the Notes column. No row may be skipped.

---

## 2. Fixtures and harness

Create two complete tenants in local libSQL before each test class:

| Fixture | Contents |
|---|---|
| **Tenant A** (`wsA`, user `uA`, session cookie `sA`) | 2 clients, 2 engagements (one retainer, one fixed-scope), each with 2 allowances, 1 open + 1 closed period, usage entries, 2 versions, 2 revision rounds, 1 draft CR, 1 pending CR with an active approval link (`tokenA`), 1 approved CR with decision, 1 blocker, 1 `ready` attachment with object `ws/wsA/<random>`, 1 trial or paid entitlement. |
| **Tenant B** (`wsB`, user `uB`, session cookie `sB`) | Same shape, with distinct IDs and `tokenB`; use recognisable marker values (e.g. client name `CANARY-B`) so leakage is detectable in responses, CSV, and logs. |
| **Outsider** | No session; and a valid session for a user with no workspace (`onboarding`). |

**Harness requirements**

- One helper `expectTenant404(response)` asserting: HTTP 404, error envelope `{ error: { code, message, requestId } }` identical to a random/nonexistent ID, and no case-specific detail.
- One helper `expectUnchanged(table, id)` asserting no row mutation, no soft-delete, no audit row, and no file deletion after a failed attempt (`AU`).
- One helper `assertNoPIIInLogs()` run after each test class (§5.13/§8.9, threat model §4).
- Public-approval tests run with `sA`, with `sB`, and with no cookie — all three must be token-scoped only.
- All IDs come from fixtures; no test may depend on ID ordering or guessability. ULID/UUIDv7 is not a security control (§6.1).

---

## 3. Naming convention

Test function names are stable and mechanically derivable from the matrix:

```text
<layer>.tenant.<endpoint-id>.<scenario>.<expected>
```

- `<layer>` ∈ `repo` (repository against local libSQL), `api` (HTTP integration), `e2e` (browser).
- `<endpoint-id>` is the ID in the matrix (e.g. `C-03`, `P-01`, `F-03`).
- `<scenario>` is a code from §4.
- `<expected>` is an outcome code from §4.

Examples:

```text
api.tenant.C-03.foreign-id-read.404
api.tenant.U-02.foreign-child-id.404
api.tenant.W-02.workspace-id-in-body.ignored
repo.tenant.CR-05.foreign-cr-id.404
api.tenant.P-01.foreign-token.200-public-dto-only
e2e.tenant.F-03.foreign-download.404
api.tenant.BL-03.foreign-workspace-override.ignored
```

Each row also carries a tracker ID `T-<group>-<nn>` used in PR checklists and the launch gate (§13.9).

---

## 4. Scenario and expected codes

| Code | Meaning |
|---|---|
| `FR-r` | Read with another workspace's resource ID. |
| `FR-u` | Update/patch with another workspace's resource ID. |
| `FR-d` | Delete/archive with another workspace's resource ID. |
| `FC` | Foreign **child** ID supplied as a body FK on an owned parent (allowance, billing period, CR, link, attachment, client). Must also match the same engagement. |
| `BW` | `workspace_id` or equivalent tenant selector supplied in body/query/header. Must be ignored (or 400); scope never changes. |
| `LS` | List + cursor scoping: no foreign rows, and a cursor from A cannot page into B. |
| `NS` | No/expired session → 401 before any tenant lookup. |
| `RO` | Read-only entitlement attempts a write → 403 (not 404); export/deletion still allowed. |
| `PT` | Public token owned by B presented with session A / no session → only B's minimal public payload; never A's data. |
| `TK` | Token wrong, expired, revoked, consumed/reused, or cross-workspace → 404/410 per §7.10, no CR data. |
| `IDK` | Idempotency key reused across tenants → separate caches; A's key cannot return B's result. |
| `SU` | Presigned URL / object key from another workspace prefix (`ws/wsB/...`) presented by A. |
| `WH` | Webhook: invalid signature, stale/replayed event, foreign `workspace_id` in payload. |
| `DH` | DTO field allowlist: no internal IDs, other clients, notes, tokens, or PII in the response. |
| `AU` | No audit event written for a failed cross-tenant attempt; no cross-tenant entity ID in audit metadata. |

| Expected | Meaning |
|---|---|
| `404` | Cross-tenant or nonexistent; generic envelope (§6.8, §7.16). |
| `401` | No/expired session. |
| `403` | Entitlement/role failure only. |
| `400` | Validation failure (unknown key, malformed input). |
| `409` | Conflict (terminal state, consumed link, closed period). |
| `ignored` | Input accepted but never used for authorization/scope. |
| `200-public-dto-only` | Public approval response limited to §7.10 fields. |

---

## 5. Invariant checklist (§6.5 / §6.8 / §4.6)

Check off in Sprint 1 for repository-level items, and keep green in each later sprint. Every item names the test that proves it.

**Tenancy (§6.8)**

- [ ] `INV-01` Every repository function receives `workspaceId` from the authenticated session; no exported function can query tenant data without it — `repo.tenant.*`, Sprint 1.
- [ ] `INV-02` No route accepts `workspace_id` in body/query/header; Zod schemas are strict or strip-and-ignore — `BW` rows in §6, §7.
- [ ] `INV-03` Public approval queries scope by `token_hash` only and ignore sessions — `T-PUB-01`, `T-PUB-02`.
- [ ] `INV-04` Cross-tenant read/update/delete returns 404 with the same envelope as a random ID — every `FR` test.
- [ ] `INV-05` Every tenant table carries `workspace_id` and every FK is indexed — schema review + `T-GEN-01`.
- [ ] `INV-06` Every FK is validated for same-workspace membership **and** parent consistency (§6.5) — all `FC` tests.
- [ ] `INV-17` Deleting a workspace deletes all tenant rows and Tigris objects — `T-GEN-02`.
- [ ] `INV-18` One active workspace per user; exactly one `owner` member row — `T-GEN-03`.
- [ ] `INV-19` One trial per user; workspace deletion never resets it; paid outranks trial — `T-GEN-04`.
- [ ] `INV-20` No PII, tokens, IDs, or file names in logs; public DTO excludes internal IDs and other clients — `assertNoPIIInLogs()`, `DH` tests, `T-GEN-05`.

**Counting and money (§6.5, §4.6)** — tenant isolation is a precondition for these; a foreign `allowance_id`/`billing_period_id` corrupts per-allowance totals.

- [ ] `INV-07` Usage `unit`/`allowance_id` match an allowance on the same engagement; minutes/requests additive, words/slides latest, rounds cumulative — `T-U-02`, `T-V-02`, `T-R-02`, unit tests §13.2.
- [ ] `INV-08` Latest version replaces delivered quantity (never summed); rounds count once, deletion audited — `T-V-01/03`, `T-R-01/03`, §13.2.
- [ ] `INV-09` Base usage is never a billing record; approved change requests are the only billable extras; automatic overage never added to billable total — `T-CR-*` + §13.2.
- [ ] `INV-10` `covers_overage_qty <= approved_qty`; coverage is period/allowance scoped; excess coverage flagged, not rejected — `T-CR-02`, §13.2.
- [ ] `INV-11` Declined/cancelled CRs contribute zero; approved CRs and decisions immutable — `T-CR-04`, `T-PUB-02`, §13.2.
- [ ] `INV-12` Closed period accepts no new usage/versions/rounds/CRs without audited reopen — `T-E-08/09`, §13.3.
- [ ] `INV-13` Integer minor units; no floats; FX base-per-quote snapshot; no mixed-currency sums without conversion — `T-WS-04`, FX unit tests §13.2.
- [ ] `INV-14` At most one active approval link per CR; raw token shown once; hash only in storage — `T-CR-05`, DB constraint test §13.3.
- [ ] `INV-15` Expired/revoked links cannot decide; decision immutable; all lifecycle actions audited — `T-CR-07`, `T-PUB-01/02`, §6.9.
- [ ] `INV-16` Pending CR with no active link returns to `draft` — `T-CR-07`, expiry-sweep test §13.3.

---

## 6. Endpoint matrix (every endpoint in TASKPRO §7)

All paths are relative to `https://api.soloyolotools.com/api/v1` (§7.1).

### 6.1 Auth (§7.2)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-AUTH-01` | GET `/auth/google/start` | Public; random `state`/`nonce` bound to browser | `BW`, `NS` (n/a) | `400`/`ignored` | `workspace_id` query key must not steer callback destination; rate limit 10/min/IP (§7.17). |
| `T-AUTH-02` | GET `/auth/google/callback` | Public; verify state/nonce/issuer/audience/signature/expiry | `BW`, replay | `400` | State issued for session/browser A cannot complete sign-in for B; callback cannot create a session for another `google_sub`; one active workspace (§5.7, §8.2). |
| `T-AUTH-03` | POST `/auth/logout` | Session | `FR-u`, `BW`, `NS` | `404`/`401` | Body `session_id`/`user_id` from B must not revoke B's session; only `sA` is revoked (§5.7). |
| `T-AUTH-04` | GET `/me` | Session | `NS`, `DH` | `401` | Returns only uA/wsA + own entitlement; no other user or workspace fields; own workspace ID is allowed here, other IDs are not. |
| `T-AUTH-05` | DELETE `/me` | Session + CSRF | `FR-d`, `BW`, `NS` | `404`/`401` | Cannot request deletion of uB via body `user_id`/`workspace_id`; CSRF token required (§8.2). |

### 6.2 Workspace (§7.3)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-WS-01` | GET `/workspace` | Session → wsA | `NS`, `DH` | `401` | Only wsA settings; no cross-workspace field. |
| `T-WS-02` | PATCH `/workspace` | Session → wsA | `BW`, `RO` | `ignored`/`403` | Body `workspace_id=wsB` must not retarget the patch; `base_currency` immutable after first transaction (§6.7, §7.3). |
| `T-WS-03` | GET `/entitlements` | Session → wsA | `NS`, `DH` | `401` | Never return wsB's trial/subscription state; entitlement resolver is server-side (§5.8). |
| `T-WS-04` | GET `/fx/rates?base=USD&quotes=EUR,GBP` | Session; **global** cached rates | `BW`, `NS` | `ignored`/`401` | `workspace_id` query must not select another tenant's manual override; no PII or amounts to Frankfurter (§5.9, §8.7); read cache only (§13.7). |

### 6.3 Clients (§7.4)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-CLI-01` | GET `/clients` | Session → wsA | `NS`, `LS`, `DH` | `401` | No `CANARY-B`; cursor from wsB cannot page into wsA; archived filter scoped. |
| `T-CLI-02` | POST `/clients` | Session → wsA | `BW`, `RO` | `ignored`/`403` | Created row gets `workspace_id=wsA` regardless of body; name/notes validated and capped (§9.8, §11.4). |
| `T-CLI-03` | GET `/clients/:id` | Session → wsA | `FR-r`, `DH`, `AU` | `404` | Client B detail + its engagements must not leak; identical envelope to random ID; no audit on failure. |
| `T-CLI-04` | PATCH `/clients/:id` | Session → wsA | `FR-u`, `BW`, `RO` | `404`/`ignored`/`403` | Cannot rename/archive client B; `workspace_id` in body ignored. |
| `T-CLI-05` | DELETE `/clients/:id` | Session → wsA | `FR-d`, `RO`, `AU` | `404`/`403` | Cannot archive or hard-delete client B; B's engagements untouched; no audit event for B. |

### 6.4 Engagements (§7.5)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-ENG-01` | GET `/engagements` | Session → wsA | `NS`, `LS`, `DH` | `401` | Only wsA engagements + summaries; no foreign totals. |
| `T-ENG-02` | POST `/engagements` | Session → wsA | `BW`, `FC`, `RO` | `ignored`/`404`/`403` | `client_id` from B must be rejected 404; body `workspace_id` ignored; new engagement owned by wsA. |
| `T-ENG-03` | GET `/engagements/:id` | Session → wsA | `FR-r`, `DH`, `AU` | `404` | Detail with allowances and periods must contain no B rows. |
| `T-ENG-04` | PATCH `/engagements/:id` | Session → wsA | `FR-u`, `BW`, `RO` | `404`/`ignored`/`403` | Cannot edit B's terms; allowance history not editable via this route (§7.5). |
| `T-ENG-05` | DELETE `/engagements/:id` | Session → wsA | `FR-d`, `RO`, `AU` | `404`/`403` | Cannot archive B's engagement. |
| `T-ENG-06` | GET `/engagements/:id/summary` | Session → wsA | `FR-r`, `DH`, `LS` | `404` | Per-allowance and total summary must use only wsA rows; no B overage or approved amount; check no-double-counting outputs. |
| `T-ENG-07` | POST `/engagements/:id/periods` | Session → wsA | `FR-u`, `BW`, `RO` | `404`/`ignored`/`403` | Cannot open a period on B's engagement; `workspace_id` in body ignored. |
| `T-ENG-08` | POST `/engagements/:id/periods/:periodId/close` | Session → wsA | `FR-u`, `FC`, `RO` | `404`/`403` | A's path + B's `periodId` → 404; B's engagement ID → 404; closed-period lock verified (§6.5). |
| `T-ENG-09` | POST `/engagements/:id/periods/:periodId/reopen` | Session → wsA | `FR-u`, `FC`, `RO`, `AU` | `404`/`403` | Same as above; successful reopen writes an audited event scoped to wsA only. |

### 6.5 Allowances (§7.6)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-ALW-01` | GET `/engagements/:id/allowances` | Session → wsA | `FR-r`, `LS`, `DH` | `404` | No B allowance lines; ordering by `sort_order` scoped to the engagement. |
| `T-ALW-02` | POST `/engagements/:id/allowances` | Session → wsA | `FR-u`, `BW`, `FC`, `RO` | `404`/`ignored`/`403` | Cannot add an allowance to B's engagement; body `workspace_id` ignored; unit→mode mapping enforced (§6.2). |
| `T-ALW-03` | PATCH `/allowances/:id` | Session → wsA | `FR-u`, `BW`, `RO` | `404`/`ignored`/`403` | Cannot change B's `included_qty`/`overage_rate_minor`; edits blocked once usage exists in the period (§6.5). |
| `T-ALW-04` | DELETE `/allowances/:id` | Session → wsA | `FR-d`, `RO`, `AU` | `404`/`403` | Cannot archive B's allowance; archive blocked if usage exists; no foreign audit row. |

### 6.6 Usage (§7.7)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-USG-01` | GET `/engagements/:id/usage` | Session → wsA | `FR-r`, `LS`, `DH` | `404` | No B usage entries or notes in list. |
| `T-USG-02` | POST `/engagements/:id/usage` | Session → wsA | `FR-u`, `BW`, `FC`, `IDK`, `RO` | `404`/`ignored`/`403` | Both `allowance_id` and `billing_period_id` must be wsA's **and** on the same engagement; B's idempotency key must not return B's cached result; unit must match allowance (§6.5). |
| `T-USG-03` | PATCH `/usage/:id` | Session → wsA | `FR-u`, `BW`, `RO` | `404`/`ignored`/`403` | Cannot edit B's usage; only open period; body cannot retarget allowance/period across tenants (`FC`). |
| `T-USG-04` | DELETE `/usage/:id` | Session → wsA | `FR-d`, `RO`, `AU` | `404`/`403` | Cannot soft-delete B's usage; no foreign audit row; totals unchanged. |

### 6.7 Versions and revisions (§7.8)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-VER-01` | GET `/engagements/:id/versions` | Session → wsA | `FR-r`, `LS`, `DH` | `404` | No B versions; latest-wins query never picks a B row; no manuscript content in payload (§8.7). |
| `T-VER-02` | POST `/engagements/:id/versions` | Session → wsA | `FR-u`, `BW`, `FC`, `IDK`, `RO` | `404`/`ignored`/`403` | `allowance_id` must be a `latest`-mode allowance in wsA on that engagement; body cannot carry a B `content_hash`/filename; idempotency scoped. |
| `T-VER-03` | DELETE `/versions/:id` | Session → wsA | `FR-d`, `RO`, `AU` | `404`/`403` | Cannot soft-delete B's version; latest recomputes within A only; audited in A. |
| `T-REV-01` | GET `/engagements/:id/revisions` | Session → wsA | `FR-r`, `LS` | `404` | No B rounds; only non-deleted rounds counted (§6.5). |
| `T-REV-02` | POST `/engagements/:id/revisions` | Session → wsA | `FR-u`, `BW`, `FC`, `IDK`, `RO` | `404`/`ignored`/`403` | `allowance_id` must be a `rounds` allowance in wsA; idempotency scoped. |
| `T-REV-03` | DELETE `/revisions/:id` | Session → wsA | `FR-d`, `RO`, `AU` | `404`/`403` | Cannot delete B's round; deletion audited in A only (§6.5). |

### 6.8 Change requests (§7.9)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-CR-01` | GET `/engagements/:id/change-requests` | Session → wsA | `FR-r`, `LS`, `DH` | `404` | Only A's CRs; no B titles/descriptions/amounts. |
| `T-CR-02` | POST `/engagements/:id/change-requests` | Session → wsA | `FR-u`, `BW`, `FC`, `RO` | `404`/`ignored`/`403` | `allowance_id` and `billing_period_id` must be wsA's and on the same engagement; `covers_overage_qty <= approved_qty`; coverage cannot reach another period (§4.6). |
| `T-CR-03` | GET `/change-requests/:id` | Session → wsA | `FR-r`, `DH`, `AU` | `404` | No B CR, link, or decision history; no raw token in any history field. |
| `T-CR-04` | PATCH `/change-requests/:id` | Session → wsA | `FR-u`, `BW`, `RO` | `404`/`ignored`/`403` | Cannot edit B's CR; approved/declined/completed/cancelled are terminal (§6.9); approved amount immutable (§4.6). |
| `T-CR-05` | POST `/change-requests/:id/approval-links` | Session → wsA | `FR-u`, `BW`, `IDK`, `RO` | `404`/`ignored`/`403` | Cannot mint a token for B's CR; idempotent per CR while an active link exists; `rotate:true` revokes old link and returns new raw token once (§7.18). |
| `T-CR-06` | GET `/change-requests/:id/approval-links` | Session → wsA | `FR-r`, `DH` | `404` | B's link history not visible; no raw token or hash in history (§6.9). |
| `T-CR-07` | POST `/approval-links/:id/revoke` | Session → wsA | `FR-u`, `RO`, `AU`, `TK` | `404`/`403` | Cannot revoke B's link; only `active` links revocable; consumed link → 409 and decision immutable; pending CR → draft on successful revoke (§6.9). |
| `T-CR-08` | POST `/change-requests/:id/complete` | Session → wsA | `FR-u`, `RO`, `AU` | `404`/`403` | Cannot mark B's approved CR delivered; no foreign audit row. |
| `T-CR-09` | POST `/change-requests/:id/cancel` | Session → wsA | `FR-u`, `RO`, `AU` | `404`/`403` | Cannot cancel B's draft/pending CR; terminal states cannot be cancelled (§6.9). |

### 6.9 Public approvals (§7.10) — token-scoped, session ignored

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-PUB-01` | GET `/public/approvals` | `token_hash` only; `Authorization: Bearer` | `PT`, `TK`, `DH`, rate limit | `404`/`410`/`200-public-dto-only` | With `tokenB` + `sA` (or no cookie), response is B's public payload only — never A's workspace, other clients, notes, or token. Wrong token → 404; expired/revoked without decision → 410 generic no data; consumed → read-only decision summary (§7.10). Fields limited to §7.10 allowlist; no `workspace_id`. Read rate limit 60/min/IP (§7.17). |
| `T-PUB-02` | POST `/public/approvals/decision` | `token_hash` only | `PT`, `TK`, `BW`, `DH`, rate limit | `404`/`410`/`409`/`200-public-dto-only` | `tokenB` with `sA` decides B's CR only; cannot inject `workspace_id` or `change_request_id` in body; same decision retry → 200, conflicting → 409; only `active` non-expired link decides; approved amount fixed at approval (§4.6, §6.9); decision rate limit 10/min/IP. |

**Public-scoping assertions (explicit)**

1. Send `tokenB` with cookie `sA`: assert response contains no wsA field and no `CANARY-A`; assert only B's client display name / engagement / CR title, quantity, unit, amount, `expires_at`, statuses.
2. Send `tokenA` with cookie `sB`: symmetric result.
3. Send a valid `tokenA` with no cookie: works; prove the endpoint never reads session scope.
4. Body with `workspace_id`, `change_request_id`, `approval_link_id`, or `amount_minor`: ignored or 400; decision still targets only the token's CR.
5. After a decision, replay with the same token: 200 with read-only summary; conflicting decision: 409; no second `approval_decisions` row.

### 6.10 Blockers (§7.11)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-BLK-01` | GET `/engagements/:id/blockers` | Session → wsA | `FR-r`, `LS` | `404` | No B blockers/revised dates. |
| `T-BLK-02` | POST `/engagements/:id/blockers` | Session → wsA | `FR-u`, `BW`, `FC`, `RO` | `404`/`ignored`/`403` | Cannot open a blocker on B's engagement; body `workspace_id` ignored; date validation (§10.4). |
| `T-BLK-03` | PATCH `/blockers/:id` | Session → wsA | `FR-u`, `BW`, `RO` | `404`/`ignored`/`403` | Cannot resolve or change due date on B's blocker; revised-date history audited in A only. |
| `T-BLK-04` | DELETE `/blockers/:id` | Session → wsA | `FR-d`, `RO`, `AU` | `404`/`403` | Cannot delete B's blocker; no foreign audit row. |

### 6.11 Files (§7.12)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-FIL-01` | POST `/engagements/:id/attachments` | Session → wsA | `FR-u`, `BW`, `SU`, `RO` | `404`/`ignored`/`403` | Cannot presign under `ws/wsB/`; object key is server-generated `ws/<sessionWorkspaceId>/<random>` (§5.6); quota checked against wsA only; pending row scoped to wsA. |
| `T-FIL-02` | POST `/attachments/:id/confirm` | Session → wsA; pending row | `FR-u`, `SU`, `RO`, `AU` | `404`/`403` | Cannot confirm B's pending attachment or an object under B's prefix; HEAD verifies the *expected* key, size and type (§5.6); confirm before upload → 4xx. |
| `T-FIL-03` | GET `/attachments/:id/download` | Session → wsA; row scope rechecked before signing | `FR-r`, `SU`, `AU` | `404` | Cannot download B's attachment; presigned GET minted only for an A row; expired URL rejected; `Content-Disposition: attachment`, `nosniff` (§8.5). |
| `T-FIL-04` | DELETE `/attachments/:id` | Session → wsA | `FR-d`, `RO`, `AU` | `404`/`403` | Cannot delete B's object or row; no foreign audit row; wsA `storage_used_bytes` adjusted only for A. |

### 6.12 Billing (§7.13)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-BIL-01` | POST `/billing/checkout` | Session → wsA; CSRF | `BW`, `FR-u`, `RO` | `ignored`/`404`/`403` | Cannot create a checkout for wsB or choose another plan/price from the body; server derives workspace + `provider_price_id`; hosted checkout URL only (§5.8, §8.6). |
| `T-BIL-02` | POST `/billing/portal` | Session → wsA; CSRF | `BW`, `RO` | `ignored`/`403` | Portal URL only for wsA's provider customer; short-lived (§8.6); no cross-tenant customer ID in body. |
| `T-BIL-03` | POST `/webhooks/dodo` | Dodo signature + raw body; **no session** | `WH`, `BW`, `AU`, `IDK` | `400`/`ignored` | Invalid signature / stale timestamp rejected with no state change; replayed `webhook-id` ignored (unique `event_id`); payload `workspace_id` ignored — resolve by `provider_subscription_id`/`provider_customer_id`; event cannot entitle wsB; redacted payload in `webhook_events` (§5.8, §6.2, §8.6). |

### 6.13 Exports (§7.14)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-EXP-01` | GET `/engagements/:id/export.csv` | Session → wsA | `FR-r`, `DH`, `LS` | `404` | CSV contains only A's allowances/usage/versions/revisions/CRs/summary; no `CANARY-B`; FX columns come from wsA snapshots; no token/PII in CSV (§6.7, §8.9). |
| `T-EXP-02` | GET `/reports/print` | Session → wsA | `BW`, `DH`, `RO` | `ignored` | No ID path, so scope comes only from session; `workspace_id`/`client_id` query keys must not change the report; read-only users **may** export (§6.10); no B client data. |

### 6.14 Events (§7.15)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-EVT-01` | POST `/events` | Session if present | `BW`, `DH` | `ignored`/`400` | Body `workspace_id`/`user_id` ignored; event cannot be attributed to wsB; allowlisted names only and PII props stripped (§1.5, §6.2); no client names/notes/amounts/file names (§8.9). |

### 6.15 Health (§12.2 / §7.1)

| ID | Method + path | Scope source | Scenarios | Expected | Notes |
|---|---|---|---|---|---|
| `T-GEN-HEALTH` | GET `/api/v1/health` | Public | `DH` | `200` | No tenant data, IDs, or PII in body or logs; used by uptime probe (§12.2). |

---

## 7. Cross-cutting tests (§7.16–§7.18)

| ID | Test | Assertion | Sprint |
|---|---|---|---|
| `T-GEN-01` | Schema inventory | Every tenant table has `workspace_id`; every FK indexed (§6.1, §6.4). | 1 |
| `T-GEN-02` | Workspace deletion | All A tenant rows and `ws/wsA/...` objects deleted; B untouched (INV-17). | 1/2 |
| `T-GEN-03` | Ownership constraints | Second active workspace for uA rejected; exactly one `owner` member row (INV-18). | 2 |
| `T-GEN-04` | Trial integrity | Delete + recreate workspace does not reset `trial_ends_at`; paid outranks trial (INV-19). | 5 |
| `T-GEN-05` | Log hygiene | After every test class, no PII/token/raw-ID pattern in logs; error envelope generic (INV-20, threat model §4). | 1 |
| `T-GEN-RO-*` | Read-only write sweep | For every write endpoint above, `RO` → 403; exports/delete-account still allowed (§6.10). | 2–5 |
| `T-GEN-ERR` | Error envelope parity | Foreign ID and random ID produce byte-identical envelope shape, status 404; 403 only for entitlement (§7.16). | 1+ |
| `T-GEN-AUTHZ-ORDER` | Auth before scope | Unauthenticated request to any tenant endpoint is 401, never 404/403 that leaks existence. | 1+ |
| `T-GEN-IDK` | Cross-tenant idempotency | Cache key includes workspaceId + endpoint; A's key never returns B's response (§7.18). | 3/4 |
| `T-GEN-AU` | Audit isolation | Failed cross-tenant attempt writes no audit row with a foreign entity ID (§6.2, §8.3). | 1+ |
| `T-GEN-NO-ADMIN-ROUTE` | Route inventory | No admin/override route exists in the public API; every `/api/v1` route is session-scoped, token-scoped, signature-verified, or health (threat model TM-50). | 1+ |
| `T-GEN-CORS` | CORS allowlist | Unknown Origin rejected; only app origin + preview origins allowed (§12.2, §13.1). | 1 |
| `T-GEN-RATE` | Rate-limit order | Auth 10/min/IP; public read 60/min, decision 10/min; authenticated 120/min/user (§7.17). | 2/4 |

**Note on `T-GEN-NO-ADMIN-ROUTE`:** if Sprint 7 adds an admin capability, this test must be rewritten with separate authentication and audit requirements, not simply disabled.

---

## 8. Free-site non-regression hooks

Tenant tests must not come at the cost of the free site (§13.8, threat model §5).

| ID | Test | Assertion |
|---|---|---|
| `T-FREE-01` | `pnpm test` + existing E2E | Existing 676 unit tests and free-page E2E checks green; free tool URLs, formulas, and local-only storage unchanged. |
| `T-FREE-02` | Network allowlist | No API/Tigris/Google-auth origin requested from free tool pages; app pages request only API/Tigris/Google redirect (§11.5). |
| `T-FREE-03` | Sitemap/headers | Free routes canonical and present; `/app/*` and `/approve/*` `noindex` and absent from sitemap (§9.8). |
| `T-FREE-04` | GTM/ads | Exactly one GTM tag on free/marketing pages with consent gating; zero GTM/ads/consent scripts on app/approval (§11.5). |
| `T-FREE-05` | CSP | No `unsafe-inline`; strict hash-based CSP; route-specific `_headers` (§3.2, §9.8). |

---

## 9. Sprint assignment and exit criteria

**Sprint 1** — repository-scope tests (`repo.tenant.*`), schema/FK constraints, CORS, error envelope, log redaction, no-admin-route inventory, migration dry-run. Acceptance: "tenant-scope integration tests" green (§14 Sprint 1).
**Sprint 2** — auth/workspace rows, ownership, read-only sweep begins, CSRF/Origin, session revocation, one-workspace constraint. Acceptance: "Cross-tenant access returns 404" (§14 Sprint 2).
**Sprint 3** — clients, engagements, allowances, usage, periods, exports/CSV rows plus `FC`/`IDK`/`DH`.
**Sprint 4** — versions, revisions, CRs, approval links, public approvals, blockers, files rows plus token `TK`/`PT`/`SU` cases.
**Sprint 5** — billing rows, `WH`, trial/paid entitlement sweep.
**Sprint 6** — full security regression, free-site hooks, launch gate (§13.9).

**Exit criteria for "tenant isolation tested" (§13.9):**

- [ ] Every `T-*` row in §6 has at least one passing `FR`/`BW`/`PT`/`WH` test as applicable.
- [ ] Every cross-tenant ID attempt returns 404 with the generic envelope; no 403 leaks tenant existence; no 500.
- [ ] No endpoint accepts `workspace_id` as an authorization input (`BW` everywhere applicable).
- [ ] Public approval tests prove token-only scoping under three cookie states.
- [ ] No cross-tenant mutation, audit row, CSV row, or file object observed after a failed attempt.
- [ ] No PII, tokens, raw IDs, or file names in logs (`T-GEN-05`).
- [ ] Free-site regression hooks green (`T-FREE-01…05`).
- [ ] CI runs this matrix on every PR (§12.2); failures block merge.

**Implementation note for Sprint 1:** make tenant scope impossible to forget — repository functions take `workspaceId` as a required first argument; middleware sets `ctx.workspaceId` from the session and public/webhook routes never call it; Zod schemas reject or strip unknown keys; a shared `assertOwnedChild(workspaceId, parentId, table, id)` helper performs the `FC` checks; DTO builders are explicit allowlists (app DTO vs public DTO); idempotency keys are stored as `(workspaceId, endpoint, key)`.
