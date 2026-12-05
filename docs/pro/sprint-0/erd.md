# SoloYolo Pro — Entity Relationship Diagram (Sprint 0)

**Source of truth:** `TASKPRO.md` §6.2 (tables), §6.3 (relationships), §4.6 (billing invariants), §6.10 (trial/entitlements).
**Companion:** [`schema-draft.md`](./schema-draft.md) holds the authoritative full column list and DDL. Only the relationship-bearing columns are shown here so the diagram stays readable.

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "has sessions"
    USERS ||--o{ WORKSPACES : "owns (at most one active)"
    USERS ||--o{ WORKSPACE_MEMBERS : "member (owner row)"
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : "has members"
    WORKSPACES ||--o{ CLIENTS : "contains"
    WORKSPACES ||--o{ SUBSCRIPTIONS : "paid plan"
    WORKSPACES ||--o{ AUDIT_EVENTS : "records"
    CLIENTS ||--o{ ENGAGEMENTS : "has"

    ENGAGEMENTS ||--o{ ENGAGEMENT_ALLOWANCES : "budget lines"
    ENGAGEMENTS ||--o{ BILLING_PERIODS : "periods"
    ENGAGEMENTS ||--o{ USAGE_ENTRIES : "base usage"
    ENGAGEMENTS ||--o{ ENGAGEMENT_VERSIONS : "latest-wins snapshots"
    ENGAGEMENTS ||--o{ REVISION_ROUNDS : "cumulative rounds"
    ENGAGEMENTS ||--o{ CHANGE_REQUESTS : "extra work"
    ENGAGEMENTS ||--o{ BLOCKERS : "client delays"
    ENGAGEMENTS ||--o{ ATTACHMENTS : "proof files"

    BILLING_PERIODS ||--o{ BILLING_PERIOD_ALLOWANCES : "per-period totals"
    ENGAGEMENT_ALLOWANCES ||--o{ BILLING_PERIOD_ALLOWANCES : "snapshots"
    ENGAGEMENT_ALLOWANCES ||--o{ USAGE_ENTRIES : "additive units"
    ENGAGEMENT_ALLOWANCES ||--o{ ENGAGEMENT_VERSIONS : "latest units"
    ENGAGEMENT_ALLOWANCES ||--o{ REVISION_ROUNDS : "rounds units"
    ENGAGEMENT_ALLOWANCES ||--o{ CHANGE_REQUESTS : "billed against"
    BILLING_PERIODS ||--o{ USAGE_ENTRIES : "scopes"
    BILLING_PERIODS ||--o{ CHANGE_REQUESTS : "scopes"

    CHANGE_REQUESTS ||--o{ APPROVAL_LINKS : "regenerable links"
    CHANGE_REQUESTS ||--o| APPROVAL_DECISIONS : "one immutable decision"
    APPROVAL_LINKS ||--o| APPROVAL_DECISIONS : "decided via"
    CHANGE_REQUESTS |o--o{ ATTACHMENTS : "optional proof"

    USERS ||--o{ USAGE_ENTRIES : "created_by"
    USERS ||--o{ ENGAGEMENT_VERSIONS : "created_by"
    USERS ||--o{ REVISION_ROUNDS : "created_by"
    USERS ||--o{ CHANGE_REQUESTS : "created_by"
    USERS ||--o{ APPROVAL_LINKS : "created/revoked by"
    USERS ||--o{ ATTACHMENTS : "uploaded_by"

    WORKSPACES |o..o{ PRODUCT_EVENTS : "optional analytics scope"
    USERS |o..o{ PRODUCT_EVENTS : "optional actor"

    USERS {
        text id PK "ULID/UUIDv7"
        text google_sub UK "pseudonymous, retained after deletion"
        text email UK
        integer trial_started_at "set once, never reset"
        integer trial_ends_at "started + 14 days"
        integer deleted_at
    }
    SESSIONS {
        text id PK
        text user_id FK
        text token_hash UK "SHA-256 of cookie token"
        integer expires_at
        integer revoked_at
    }
    WORKSPACES {
        text id PK "tenant root"
        text owner_user_id FK "at most one active row per user"
        text name
        text base_currency "default USD"
        text timezone "default UTC"
        integer storage_used_bytes
        integer storage_quota_bytes "default 52428800"
        integer deleted_at
    }
    WORKSPACE_MEMBERS {
        text workspace_id PK "composite PK; FK to WORKSPACES"
        text user_id PK "composite PK; FK to USERS"
        text role "owner at launch"
    }
    CLIENTS {
        text id PK
        text workspace_id FK
        text name
        integer archived_at
    }
    ENGAGEMENTS {
        text id PK
        text workspace_id FK
        text client_id FK
        text template "retainer | fixed_scope"
        text period_type "monthly | project"
        text currency
        text status "active | paused | completed | archived"
        integer archived_at
    }
    ENGAGEMENT_ALLOWANCES {
        text id PK
        text workspace_id FK
        text engagement_id FK
        text label "unique with engagement_id"
        text unit "minutes | words | slides | requests | rounds"
        text measurement_mode "additive | latest | cumulative"
        integer included_qty
        integer rate_basis_qty
        integer overage_rate_minor
        integer rollover_enabled "0/1"
        integer sort_order
        text status "active | archived"
    }
    BILLING_PERIODS {
        text id PK
        text workspace_id FK
        text engagement_id FK
        text period_start "unique with engagement_id"
        text period_end
        text status "open | closed"
        integer reopen_count
    }
    BILLING_PERIOD_ALLOWANCES {
        text id PK
        text workspace_id FK
        text billing_period_id FK "unique with allowance_id"
        text allowance_id FK "unique with billing_period_id"
        integer opening_carry_qty
        integer included_qty
        integer base_used_qty
        integer approved_extra_qty
        integer covered_overage_qty
        integer unbilled_overage_qty "estimate only"
        integer unbilled_overage_amount_minor "never billable automatically"
        text currency
        text fx_rate_to_base "decimal string"
        integer computed_at
    }
    USAGE_ENTRIES {
        text id PK
        text workspace_id FK
        text engagement_id FK
        text billing_period_id FK
        text allowance_id FK
        text occurred_on "ISO date"
        integer quantity "additive units only"
        text unit
        text created_by FK
        integer deleted_at
    }
    ENGAGEMENT_VERSIONS {
        text id PK
        text workspace_id FK
        text engagement_id FK
        text allowance_id FK "unique with version_no"
        integer version_no "starts at 1"
        text label
        integer quantity "latest row sets delivered count"
        text unit "words | slides"
        text content_hash
        text occurred_on
        text created_by FK
    }
    REVISION_ROUNDS {
        text id PK
        text workspace_id FK
        text engagement_id FK
        text allowance_id FK "unique with round_no"
        integer round_no "starts at 1"
        text occurred_on
        text created_by FK
        integer deleted_at
    }
    CHANGE_REQUESTS {
        text id PK
        text workspace_id FK
        text engagement_id FK
        text allowance_id FK
        text billing_period_id FK
        text status "draft | pending | approved | declined | completed | cancelled"
        integer requested_qty
        integer approved_qty "immutable at approval"
        integer covers_overage_qty "0..approved_qty"
        text unit
        integer rate_minor
        integer rate_basis_qty
        integer requested_amount_minor
        integer approved_amount_minor "fixed forever"
        text currency
        text fx_rate_to_base "decimal string snapshot"
        text approved_via_link_id "logical reference; no FK in schema"
        integer version "optimistic concurrency"
        text created_by FK
    }
    APPROVAL_LINKS {
        text id PK
        text workspace_id FK
        text change_request_id FK "at most one active row"
        text token_hash UK "SHA-256; raw token never stored"
        text token_prefix
        text status "active | revoked | expired | consumed"
        integer expires_at
        integer revoked_at
        integer consumed_at
        text created_by FK
        text revoked_by FK
    }
    APPROVAL_DECISIONS {
        text id PK
        text workspace_id FK
        text change_request_id FK "one per change request"
        text approval_link_id FK
        text decision "approved | declined"
        integer decided_at
    }
    BLOCKERS {
        text id PK
        text workspace_id FK
        text engagement_id FK
        text type "asset | feedback | approval | access | other"
        text opened_on
        text resolved_on
        text revised_due_date
    }
    ATTACHMENTS {
        text id PK
        text workspace_id FK
        text engagement_id FK
        text change_request_id FK "nullable proof link"
        text object_key UK "ws/<id>/<random>"
        text filename
        text content_type
        integer size_bytes
        text checksum
        text status "pending | ready | deleted"
        text uploaded_by FK
        integer deleted_at
    }
    SUBSCRIPTIONS {
        text id PK
        text workspace_id FK "one live row per workspace"
        text provider_subscription_id UK
        text plan "pro_monthly | pro_annual"
        text status "active | past_due | on_hold | canceled | expired"
        integer current_period_end
        integer grace_ends_at
        integer cancel_at
    }
    WEBHOOK_EVENTS {
        text id PK
        text event_id UK "dodo webhook id; idempotency"
        text event_type
        integer received_at
        integer processed_at
    }
    AUDIT_EVENTS {
        text id PK
        text workspace_id FK
        text actor_user_id "nullable for client/system"
        text actor_type "owner | client | system"
        text action
        text entity_type
        text entity_id
        integer created_at
    }
    FX_RATES {
        text id PK
        text base_currency
        text quote_currency
        text rate "decimal string; base units per quote unit"
        text as_of_date
        text source "frankfurter | manual"
        integer fetched_at
    }
    PRODUCT_EVENTS {
        text id PK
        text workspace_id "nullable; no FK per §6.2"
        text user_id "nullable; no FK per §6.2"
        text name
        text props_json "no PII"
        integer created_at
    }
```

## Ownership and tenancy narrative

- **Identity root — `users`.** A user is created from Google sign-in and is uniquely identified by `google_sub`. Sessions, created-by references, and the internal 14-day trial hang off the user. The trial is **user-owned** (`trial_started_at`, `trial_ends_at`), set once when the first workspace is created, never reset by workspace deletion or sign-out (§1.4, §6.10). After account deletion the row may be scrubbed of `email`, `name`, and `avatar_url` while the pseudonymous `google_sub` is retained for trial-abuse prevention.
- **Tenant root — `workspaces`.** The workspace is the tenant boundary. At launch a user owns **at most one non-deleted workspace**: `workspaces(owner_user_id)` is unique where `deleted_at IS NULL`. `workspace_members` carries exactly one `owner` row per workspace today; it exists so team roles can be added later without a schema rewrite. The paid subscription is **workspace-owned**, not user-owned, and a paid subscription always outranks the user's trial during entitlement resolution (§5.8, §6.10).
- **Tenant scoping.** Every tenant table carries `workspace_id`; repository functions require it from the authenticated session, and no route accepts it from a client. Public approval reads are scoped by token hash only and never expose a workspace ID (§6.8). Deleting a workspace deletes all tenant rows and files.
- **Domain graph.** A `client` owns many `engagements`; each engagement owns many `engagement_allowances` (the multiple allowances — e.g. minutes + requests, words + rounds, slides + rounds) and many `billing_periods`. Each `(period, allowance)` pair has exactly one `billing_period_allowances` totals row. Additive units (`minutes`, `requests`) arrive as `usage_entries`; latest-wins units (`words`, `slides`) arrive as immutable `engagement_versions` where only the newest `version_no` counts; cumulative units (`rounds`) arrive as `revision_rounds` counted once each. Automatic overage is stored only as an estimate on `billing_period_allowances` and is never a billable record.
- **Billable graph.** Extra work is a `change_request` against one allowance in one period. A change request can accumulate many `approval_links` over time (regeneration revokes the previous link), but **at most one is `active`** at a time. It has **at most one immutable `approval_decision`**, which records the link that carried it; a decision freezes `approved_qty` and `approved_amount_minor`, and corrections require a new change request. Approved change requests are the only source of `billable_total` (§4.6).
- **Global/supporting tables.** `fx_rates` (Frankfurter v2 cache with manual overrides), `webhook_events` (Dodo idempotency), and `product_events` (PII-free analytics) are not tenant-owned in the FK sense. `product_events` has optional `workspace_id`/`user_id` columns for filtering but no declared FK, matching §6.2. `__migrations` is a deployment journal (§6.6), not part of the domain model, so it is intentionally absent here.
