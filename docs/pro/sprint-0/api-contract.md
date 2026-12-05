# Sprint 0 — API contract

Source: `TASKPRO.md` §7 (Revision 3). Shared TypeScript types: [`shared/types.ts`](../../shared/types.ts). This is the contract to implement in Sprint 1; it is intentionally unchanged by the free site.

## Conventions

- Base URL: `https://api.soloyolotools.com/api/v1`.
- JSON only. Auth is a session cookie (`HttpOnly`, `Secure`, `SameSite=Lax`, `Domain=.soloyolotools.com`, `Path=/`). Sensitive mutations additionally require `Origin` allowlist plus a double-submit CSRF token.
- Dates are ISO 8601 calendar dates; timestamps are ISO 8601 UTC strings in JSON (integer epoch milliseconds in SQLite).
- Money is integer minor units plus an ISO 4217 currency code. Quantities are integers. FX rates are decimal strings; `fx_rate_to_base` is **base units per one quote unit**.
- Lists accept `?limit=50&cursor=…` with `limit <= 100`, returning `{ items, nextCursor }`.
- Creates that can be retried accept `Idempotency-Key` (`change_request.create`, `approval_link.create`, `usage.create`, `version.create`, `revision.create`).
- No route accepts `workspace_id` from the client; it is always derived from the session. No client name, note, amount or document content appears in a URL.
- Every response carries a request ID in a header. Errors use `{ error: { code, message, requestId, details? } }`. Tenant misses return `404`, never `403`.
- CORS allows `https://soloyolotools.com` and Pages preview origins only; all other origins are rejected. API responses set their own strict security headers.

## Endpoint list

Legend: **O** = owner session required, **P** = public token-scoped, **–** = unauthenticated. Writes are blocked in `read_only` entitlement unless noted.

### Auth (§7.2)

| Method | Path | Auth | Request | Response | Notes |
| --- | --- | --- | --- | --- | --- |
| GET | `/auth/google/start` | – | – | 302 → Google | Set state, nonce, PKCE verifier; rate limited. |
| GET | `/auth/google/callback` | – | `code`, `state` | 302 → `/app/#/` | Verify nonce, issuer, audience, ID token signature; rotate session. |
| POST | `/auth/logout` | O | – | 204 | Revoke session; clear cookie. |
| GET | `/me` | O | – | `MeResponse` | User, active workspace or null, entitlement. |
| DELETE | `/me` | O | Confirmation body | 202 | Account deletion request; see §6.10 retention. |

### Workspace (§7.3)

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| GET | `/workspace` | O | – | `Workspace` |
| PATCH | `/workspace` | O | `UpdateWorkspaceRequest` | `Workspace` |
| GET | `/entitlements` | O | – | `EntitlementsResponse` |
| GET | `/fx/rates?base=USD&quotes=EUR,GBP` | O | – | `FxRatesResponse` |

`GET /fx/rates` reads the Turso cache only. It never calls Frankfurter during a request. A stale or missing rate is reported with `stale: true`, never substituted with an invented number.

### Clients (§7.4)

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| GET | `/clients` | O | `PaginationQuery` (plus `includeArchived`) | `Paginated<Client>` |
| POST | `/clients` | O | `CreateClientRequest` | 201 `Client` |
| GET | `/clients/:id` | O | – | `Client` + engagements |
| PATCH | `/clients/:id` | O | `UpdateClientRequest` | `Client` |
| DELETE | `/clients/:id` | O | – | 204 (archive; hard delete only without engagements) |

### Engagements and periods (§7.5)

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| GET | `/engagements` | O | `PaginationQuery` | `Paginated<Engagement & summary>` |
| POST | `/engagements` | O | `CreateEngagementRequest` | 201 `Engagement` |
| GET | `/engagements/:id` | O | – | `Engagement` + allowances + periods |
| PATCH | `/engagements/:id` | O | `UpdateEngagementRequest` | `Engagement` |
| DELETE | `/engagements/:id` | O | – | 204 (archive) |
| GET | `/engagements/:id/summary` | O | – | `EngagementSummary` |
| POST | `/engagements/:id/periods` | O | `OpenPeriodRequest` | 201 `BillingPeriod` |
| POST | `/engagements/:id/periods/:periodId/close` | O | – | `BillingPeriod` |
| POST | `/engagements/:id/periods/:periodId/reopen` | O | Reason | `BillingPeriod` + audit event |

Closing a period freezes new usage, versions, rounds and change requests. Pending requests may still be decided.

### Allowances (§7.6)

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| GET | `/engagements/:id/allowances` | O | – | `readonly Allowance[]` |
| POST | `/engagements/:id/allowances` | O | `CreateAllowanceRequest` | 201 `Allowance` |
| PATCH | `/allowances/:id` | O | `UpdateAllowanceRequest` | `Allowance` |
| DELETE | `/allowances/:id` | O | – | 204 (blocked once usage exists in a period) |

Allowed unit → mode mappings: `minutes`/`requests` → `additive`; `words`/`slides` → `latest`; `rounds` → `cumulative`.

### Usage, versions, revisions (§7.7, §7.8)

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| GET | `/engagements/:id/usage` | O | `PaginationQuery` | `Paginated<UsageEntry>` |
| POST | `/engagements/:id/usage` | O | `CreateUsageRequest` + idempotency key | 201 `UsageEntry` |
| PATCH | `/usage/:id` | O | `UpdateUsageRequest` | `UsageEntry` |
| DELETE | `/usage/:id` | O | – | 204 + audit event |
| GET | `/engagements/:id/versions` | O | – | `readonly EngagementVersion[]` |
| POST | `/engagements/:id/versions` | O | `CreateVersionRequest` + idempotency key | 201 `EngagementVersion` |
| DELETE | `/versions/:id` | O | – | 204 + audit event; latest recomputes |
| GET | `/engagements/:id/revisions` | O | – | `readonly RevisionRound[]` |
| POST | `/engagements/:id/revisions` | O | `CreateRevisionRequest` + idempotency key | 201 `RevisionRound` |
| DELETE | `/revisions/:id` | O | – | 204 + audit event |

### Change requests and approval links (§7.9)

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| GET | `/engagements/:id/change-requests` | O | `PaginationQuery` | `Paginated<ChangeRequest>` |
| POST | `/engagements/:id/change-requests` | O | `CreateChangeRequestRequest` + idempotency key | 201 `ChangeRequest` (`draft`) |
| GET | `/change-requests/:id` | O | – | `ChangeRequest` + link/decision history |
| PATCH | `/change-requests/:id` | O | `UpdateChangeRequestRequest` | `ChangeRequest` (only while `draft`) |
| POST | `/change-requests/:id/approval-links` | O | Idempotency key | 201 `ApprovalLinkToken` (raw token once) |
| GET | `/change-requests/:id/approval-links` | O | – | `readonly ApprovalLink[]` (no tokens) |
| POST | `/approval-links/:id/revoke` | O | Reason | `ApprovalLink` |
| POST | `/change-requests/:id/complete` | O | – | `ChangeRequest` (`completed`) |
| POST | `/change-requests/:id/cancel` | O | – | `ChangeRequest` (`cancelled`) |

Status machine: `draft` → `pending` (link created/regenerated) → `approved`/`declined` → `completed` (approved only). Revoke/expire with no decision returns `pending` → `draft`. Terminal states require a new change request for a correction.

### Public approvals (§7.10)

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| GET | `/public/approvals` | P (`Authorization: Bearer <token>`) | – | `PublicApprovalResponse` |
| POST | `/public/approvals/decision` | P | `DecisionRequest` | `ApprovalDecision` |

The raw token travels in the header, never in the URL. Expired or revoked links return `410` with a generic message and no change request data. A consumed link with a decision may return the read-only decision summary. Responses never include a workspace ID, other clients, internal notes, tokens or token hashes.

### Blockers (§7.11)

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| GET | `/engagements/:id/blockers` | O | – | `readonly Blocker[]` |
| POST | `/engagements/:id/blockers` | O | Blocker fields | 201 `Blocker` |
| PATCH | `/blockers/:id` | O | Resolution/revised date | `Blocker` |
| DELETE | `/blockers/:id` | O | – | 204 |

### Files (§7.12)

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| POST | `/engagements/:id/attachments` | O | `CreateAttachmentRequest` | 201 `PresignedUpload` (pending row) |
| POST | `/attachments/:id/confirm` | O | – | `Attachment` (`ready`; API HEADs object) |
| GET | `/attachments/:id/download` | O | – | `PresignedDownload` |
| DELETE | `/attachments/:id` | O | – | 204 (delete object + row) |

Allowlist: PDF, PNG, JPEG, WebP. Limits: 10 MB/file, 50 MB/workspace, 5 attachments/change request. No SVG, HTML, executables or archives. Downloads use `Content-Disposition: attachment` and `nosniff`.

### Billing (§7.13)

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| POST | `/billing/checkout` | O | `CheckoutRequest` | `CheckoutResponse` (top-level navigation to hosted Dodo checkout) |
| POST | `/billing/portal` | O | – | `PortalResponse` |
| POST | `/webhooks/dodo` | Provider signature | Raw body | 200/400 |

Webhooks are verified with the Dodo SDK `unwrap` on the raw body and deduplicated by `webhook-id`. Handled events: `subscription.active`, `subscription.renewed`, `subscription.cancelled`, `subscription.on_hold`, `subscription.expired`, `payment.succeeded`, `payment.failed`, `refund.*`.

### Exports (§7.14)

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| GET | `/engagements/:id/export.csv` | O | – | CSV with original currency, FX rate, base amount, rate date, provider attribution |
| GET | `/reports/print` | O | Engagement/period | Print-friendly summary data |

### Events (§7.15)

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| POST | `/events` | O | Non-PII product event name + props | 202 |

Aggregate events only: signup → first client → first engagement → first usage entry, first approval link sent, first approval decided, trial → paid conversion, monthly active workspaces, approval completion rate, billable extras identified, free-tool → Pro CTA clicks. No client names, notes, amounts, file names or document contents.

## Error codes

`bad_request`, `unauthorized`, `forbidden`, `not_found`, `gone`, `conflict`, `validation_failed`, `rate_limited`, `read_only`, `entitlement_required`, `internal_error`. `read_only` writes are blocked while viewing, exporting, billing and account deletion remain available.

## Free-site boundary

This contract adds no route to `soloyolotools.com` other than the static `/app/`, `/approve/` and `/pro/*` shells. Free tool URLs, formulas, content, consent-gated ads and analytics are untouched. App and approval routes are `noindex`, excluded from the sitemap, and carry route-specific CSP with no ad, GTM or analytics origins.
