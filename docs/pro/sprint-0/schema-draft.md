# SoloYolo Pro — Final Schema Draft (Sprint 0)

**Target:** SQLite / libSQL on Turso, accessed through `drizzle-orm/libsql`.
**Source of truth:** `TASKPRO.md` §6.1 (conventions), §6.2 (tables), §6.4 (indexes), §4.6 (billing invariants), §5.8/§6.10 (billing and entitlements).
**Scope:** exactly the 22 tables in §6.2 — no extra domain tables, no extra columns. `__migrations` (§6.6) is an operational journal and is deliberately not part of this draft.

## Conventions applied

| Concern | Representation |
|---|---|
| IDs | `TEXT`, ULID/UUIDv7, generated server-side (no database default) |
| Timestamps | `INTEGER` Unix epoch **milliseconds**, UTC; no ISO timestamp strings |
| Dates | `TEXT` ISO 8601 date (`YYYY-MM-DD`) |
| Money | `INTEGER` minor units; ISO 4217 `currency` code always stored alongside |
| Time / counts | `INTEGER` minutes, words, slides, requests, rounds |
| Booleans | `INTEGER` 0/1 with a domain `CHECK` |
| FX rates and rate snapshots | `TEXT` decimal strings; never `REAL`, never floats |
| Soft delete | `archived_at` on clients/engagements; `deleted_at` on usage, revisions, attachments (and on users/workspaces per §6.2) |
| Tenancy | `workspace_id` on every tenant table; every foreign key indexed |
| Rounding | `ceil(...)` and half-up money rounding happen in application code (§4.6), not in SQL floats |

## DDL

```sql
-- ===========================================================================
-- SoloYolo Pro — complete schema draft for SQLite / libSQL (Turso)
-- Apply with drizzle-kit-generated migrations; never from a request handler.
-- ===========================================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------------
-- Identity, sessions, tenancy
-- ---------------------------------------------------------------------------

CREATE TABLE users (
  id                TEXT PRIMARY KEY NOT NULL,                 -- ULID/UUIDv7
  google_sub        TEXT NOT NULL UNIQUE,                      -- retained after deletion (trial integrity)
  email             TEXT UNIQUE,                               -- scrubbed on account deletion
  name              TEXT,                                     -- scrubbed on account deletion
  avatar_url        TEXT,                                     -- scrubbed on account deletion
  trial_started_at  INTEGER,                                  -- set once; never reset
  trial_ends_at     INTEGER,                                  -- trial_started_at + 14 days (ms)
  created_at        INTEGER NOT NULL,
  last_login_at     INTEGER,
  deleted_at        INTEGER
);

CREATE TABLE sessions (
  id           TEXT PRIMARY KEY NOT NULL,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash   TEXT NOT NULL UNIQUE,                          -- SHA-256 of cookie token
  expires_at   INTEGER NOT NULL,
  created_at   INTEGER NOT NULL,
  last_seen_at INTEGER,
  revoked_at   INTEGER,
  ip_hash      TEXT,
  user_agent   TEXT                                           -- truncated by the app
);

CREATE TABLE workspaces (
  id                  TEXT PRIMARY KEY NOT NULL,
  name                TEXT NOT NULL,
  owner_user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  base_currency       TEXT NOT NULL DEFAULT 'USD',
  timezone            TEXT NOT NULL DEFAULT 'UTC',
  storage_used_bytes  INTEGER NOT NULL DEFAULT 0 CHECK (storage_used_bytes >= 0),
  storage_quota_bytes INTEGER NOT NULL DEFAULT 52428800 CHECK (storage_quota_bytes > 0),
  created_at          INTEGER NOT NULL,
  updated_at          INTEGER NOT NULL,
  deleted_at          INTEGER,
  CHECK (base_currency <> '')
);

CREATE TABLE workspace_members (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  role         TEXT NOT NULL,                                 -- 'owner' at launch
  created_at   INTEGER NOT NULL,
  PRIMARY KEY (workspace_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Clients and engagements
-- ---------------------------------------------------------------------------

CREATE TABLE clients (
  id          TEXT PRIMARY KEY NOT NULL,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  company     TEXT,
  email       TEXT,
  notes       TEXT,
  archived_at INTEGER,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE TABLE engagements (
  id              TEXT PRIMARY KEY NOT NULL,
  workspace_id    TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  client_id       TEXT NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  name            TEXT NOT NULL,
  template        TEXT NOT NULL CHECK (template IN ('retainer', 'fixed_scope')),
  period_type     TEXT NOT NULL CHECK (period_type IN ('monthly', 'project')),
  currency        TEXT NOT NULL,
  start_date      TEXT NOT NULL,                              -- ISO date
  end_date        TEXT,                                       -- ISO date, nullable
  fx_rate_to_base TEXT NOT NULL,                              -- decimal string: base units per 1 quote unit
  fx_as_of_date   TEXT NOT NULL,                              -- ISO date
  fx_source       TEXT NOT NULL CHECK (fx_source IN ('frankfurter', 'manual')),
  status          TEXT NOT NULL CHECK (status IN ('active', 'paused', 'completed', 'archived')),
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL,
  archived_at     INTEGER
);

-- Multiple allowance lines per engagement. (engagement_id, label) is unique,
-- which is workspace-scoped transitively because engagement_id is.
CREATE TABLE engagement_allowances (
  id                TEXT PRIMARY KEY NOT NULL,
  workspace_id      TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  engagement_id     TEXT NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  label             TEXT NOT NULL,
  unit              TEXT NOT NULL CHECK (unit IN ('minutes', 'words', 'slides', 'requests', 'rounds')),
  measurement_mode  TEXT NOT NULL CHECK (measurement_mode IN ('additive', 'latest', 'cumulative')),
  included_qty      INTEGER NOT NULL CHECK (included_qty >= 0),
  rate_basis_qty    INTEGER NOT NULL CHECK (rate_basis_qty > 0),
  overage_rate_minor INTEGER NOT NULL CHECK (overage_rate_minor >= 0),
  rollover_enabled  INTEGER NOT NULL CHECK (rollover_enabled IN (0, 1)),
  rollover_cap_qty  INTEGER NOT NULL CHECK (rollover_cap_qty >= 0),
  sort_order        INTEGER NOT NULL,
  status            TEXT NOT NULL CHECK (status IN ('active', 'archived')),
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL,
  CHECK (
    (unit IN ('minutes', 'requests') AND measurement_mode = 'additive') OR
    (unit IN ('words', 'slides')     AND measurement_mode = 'latest')   OR
    (unit = 'rounds'                 AND measurement_mode = 'cumulative')
  )
);

-- ---------------------------------------------------------------------------
-- Periods, per-period allowance totals, and base delivery
-- ---------------------------------------------------------------------------

CREATE TABLE billing_periods (
  id            TEXT PRIMARY KEY NOT NULL,
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  engagement_id TEXT NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  period_start  TEXT NOT NULL,                               -- ISO date
  period_end    TEXT NOT NULL,                               -- ISO date
  status        TEXT NOT NULL CHECK (status IN ('open', 'closed')),
  closed_at     INTEGER,
  reopened_at   INTEGER,
  reopen_count  INTEGER NOT NULL DEFAULT 0 CHECK (reopen_count >= 0),
  created_at    INTEGER NOT NULL
);

CREATE TABLE billing_period_allowances (
  id                         TEXT PRIMARY KEY NOT NULL,
  workspace_id               TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  billing_period_id          TEXT NOT NULL REFERENCES billing_periods(id) ON DELETE CASCADE,
  allowance_id               TEXT NOT NULL REFERENCES engagement_allowances(id) ON DELETE CASCADE,
  opening_carry_qty          INTEGER NOT NULL CHECK (opening_carry_qty >= 0),
  included_qty               INTEGER NOT NULL CHECK (included_qty >= 0),
  base_used_qty              INTEGER NOT NULL CHECK (base_used_qty >= 0),
  approved_extra_qty         INTEGER NOT NULL CHECK (approved_extra_qty >= 0),
  covered_overage_qty        INTEGER NOT NULL CHECK (covered_overage_qty >= 0),
  unbilled_overage_qty       INTEGER NOT NULL CHECK (unbilled_overage_qty >= 0),
  unbilled_overage_amount_minor INTEGER NOT NULL CHECK (unbilled_overage_amount_minor >= 0),
  currency                   TEXT NOT NULL,
  fx_rate_to_base            TEXT,                            -- decimal string; nullable until snapshot
  fx_as_of_date              TEXT,                            -- ISO date
  fx_source                  TEXT CHECK (fx_source IN ('frankfurter', 'manual')),
  computed_at                INTEGER NOT NULL,
  created_at                 INTEGER NOT NULL,
  updated_at                 INTEGER NOT NULL
);

-- Base usage only: never the billing record for extra work (§4.6).
CREATE TABLE usage_entries (
  id               TEXT PRIMARY KEY NOT NULL,
  workspace_id     TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  engagement_id    TEXT NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  billing_period_id TEXT NOT NULL REFERENCES billing_periods(id) ON DELETE CASCADE,
  allowance_id     TEXT NOT NULL REFERENCES engagement_allowances(id) ON DELETE CASCADE,
  occurred_on      TEXT NOT NULL,                            -- ISO date
  quantity         INTEGER NOT NULL CHECK (quantity >= 0),
  unit             TEXT NOT NULL,
  note             TEXT,
  source           TEXT NOT NULL CHECK (source IN ('manual', 'import')),
  created_by       TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL,
  deleted_at       INTEGER
);

-- Immutable latest-wins versions (words / slides). Only the newest version_no counts.
CREATE TABLE engagement_versions (
  id             TEXT PRIMARY KEY NOT NULL,
  workspace_id   TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  engagement_id  TEXT NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  allowance_id   TEXT NOT NULL REFERENCES engagement_allowances(id) ON DELETE CASCADE,
  version_no     INTEGER NOT NULL CHECK (version_no >= 1),
  label          TEXT NOT NULL,
  quantity       INTEGER NOT NULL CHECK (quantity >= 0),
  unit           TEXT NOT NULL CHECK (unit IN ('words', 'slides')),
  count_method   TEXT NOT NULL,                              -- e.g. 'intl-segmenter-v1', 'manual'
  content_hash   TEXT,                                       -- SHA-256; nullable for manual slide counts
  note           TEXT,
  source_filename TEXT,                                      -- sanitized
  occurred_on    TEXT NOT NULL,                              -- ISO date
  created_by     TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at     INTEGER NOT NULL
);

-- Cumulative revision rounds: every non-deleted row counts exactly once.
CREATE TABLE revision_rounds (
  id            TEXT PRIMARY KEY NOT NULL,
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  engagement_id TEXT NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  allowance_id  TEXT NOT NULL REFERENCES engagement_allowances(id) ON DELETE CASCADE,
  round_no      INTEGER NOT NULL CHECK (round_no >= 1),
  label         TEXT,
  note          TEXT,
  occurred_on   TEXT NOT NULL,                               -- ISO date
  created_by    TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);

-- ---------------------------------------------------------------------------
-- Change requests and the approval-link lifecycle
-- ---------------------------------------------------------------------------

-- The only billable extra source at launch. Approved rows are immutable.
CREATE TABLE change_requests (
  id                     TEXT PRIMARY KEY NOT NULL,
  workspace_id           TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  engagement_id          TEXT NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  allowance_id           TEXT NOT NULL REFERENCES engagement_allowances(id) ON DELETE CASCADE,
  billing_period_id      TEXT NOT NULL REFERENCES billing_periods(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  description            TEXT NOT NULL,
  status                 TEXT NOT NULL CHECK (status IN ('draft', 'pending', 'approved', 'declined', 'completed', 'cancelled')),
  requested_qty          INTEGER NOT NULL CHECK (requested_qty >= 0),
  approved_qty           INTEGER CHECK (approved_qty >= 0),
  covers_overage_qty     INTEGER NOT NULL DEFAULT 0 CHECK (covers_overage_qty >= 0),
  unit                   TEXT NOT NULL,
  rate_minor             INTEGER NOT NULL CHECK (rate_minor >= 0),
  rate_basis_qty         INTEGER NOT NULL CHECK (rate_basis_qty > 0),
  requested_amount_minor INTEGER NOT NULL CHECK (requested_amount_minor >= 0),
  approved_amount_minor  INTEGER CHECK (approved_amount_minor >= 0),
  currency               TEXT NOT NULL,
  fx_rate_to_base        TEXT,                               -- decimal string snapshot at approval
  fx_as_of_date          TEXT,                               -- ISO date
  fx_source              TEXT CHECK (fx_source IN ('frankfurter', 'manual')),
  approved_via_link_id   TEXT,                               -- logical ref to approval_links; see decisions
  version                INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_by             TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at             INTEGER NOT NULL,
  updated_at             INTEGER NOT NULL,
  approved_at            INTEGER,
  declined_at            INTEGER,
  completed_at           INTEGER,
  cancelled_at           INTEGER,
  CHECK (approved_qty IS NULL OR covers_overage_qty <= approved_qty)
);

CREATE TABLE approval_links (
  id                TEXT PRIMARY KEY NOT NULL,
  workspace_id      TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  change_request_id TEXT NOT NULL REFERENCES change_requests(id) ON DELETE CASCADE,
  token_hash        TEXT NOT NULL UNIQUE,                    -- SHA-256; raw token never stored
  token_prefix      TEXT NOT NULL,                           -- first 8 chars, UI only
  status            TEXT NOT NULL CHECK (status IN ('active', 'revoked', 'expired', 'consumed')),
  expires_at        INTEGER NOT NULL,                        -- app enforces default 30d / max 90d
  created_by        TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at        INTEGER NOT NULL,
  last_viewed_at    INTEGER,
  revoked_at        INTEGER,
  revoked_by        TEXT REFERENCES users(id) ON DELETE SET NULL,
  revoke_reason     TEXT,
  consumed_at       INTEGER
);

-- One immutable decision per change request.
CREATE TABLE approval_decisions (
  id                      TEXT PRIMARY KEY NOT NULL,
  workspace_id            TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  change_request_id       TEXT NOT NULL UNIQUE REFERENCES change_requests(id) ON DELETE RESTRICT,
  approval_link_id        TEXT NOT NULL REFERENCES approval_links(id) ON DELETE RESTRICT,
  decision                TEXT NOT NULL CHECK (decision IN ('approved', 'declined')),
  note                    TEXT,
  decided_at              INTEGER NOT NULL,
  client_ip_hash          TEXT,
  client_user_agent_hash  TEXT
);

-- ---------------------------------------------------------------------------
-- Blockers, files, audit
-- ---------------------------------------------------------------------------

CREATE TABLE blockers (
  id              TEXT PRIMARY KEY NOT NULL,
  workspace_id    TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  engagement_id   TEXT NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  type            TEXT NOT NULL CHECK (type IN ('asset', 'feedback', 'approval', 'access', 'other')),
  description     TEXT NOT NULL,
  opened_on       TEXT NOT NULL,                            -- ISO date
  resolved_on     TEXT,                                     -- ISO date
  revised_due_date TEXT,                                    -- ISO date
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);

CREATE TABLE attachments (
  id               TEXT PRIMARY KEY NOT NULL,
  workspace_id     TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  engagement_id    TEXT NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  change_request_id TEXT REFERENCES change_requests(id) ON DELETE SET NULL,
  object_key       TEXT NOT NULL UNIQUE,                    -- ws/<workspace_id>/<random>
  filename         TEXT NOT NULL,                           -- sanitized
  content_type     TEXT NOT NULL,                           -- allowlist enforced by app
  size_bytes       INTEGER NOT NULL CHECK (size_bytes >= 0),
  checksum         TEXT,                                    -- SHA-256; filled at confirm
  status           TEXT NOT NULL CHECK (status IN ('pending', 'ready', 'deleted')),
  uploaded_by      TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at       INTEGER NOT NULL,
  ready_at         INTEGER,
  deleted_at       INTEGER
);

CREATE TABLE audit_events (
  id            TEXT PRIMARY KEY NOT NULL,
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL, -- nullable for client/system actions
  actor_type    TEXT NOT NULL CHECK (actor_type IN ('owner', 'client', 'system')),
  action        TEXT NOT NULL,
  entity_type   TEXT NOT NULL,
  entity_id     TEXT NOT NULL,
  metadata_json TEXT,                                       -- redacted; never a token
  ip_hash       TEXT,
  created_at    INTEGER NOT NULL
);

-- ---------------------------------------------------------------------------
-- Billing provider, provider events, FX cache, product analytics
-- ---------------------------------------------------------------------------

-- The internal trial is NOT a row here; it lives on users.trial_*.
CREATE TABLE subscriptions (
  id                       TEXT PRIMARY KEY NOT NULL,
  workspace_id             TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  provider                 TEXT NOT NULL CHECK (provider = 'dodo'),
  provider_customer_id     TEXT NOT NULL,
  provider_subscription_id TEXT NOT NULL UNIQUE,
  provider_price_id        TEXT NOT NULL,
  plan                     TEXT NOT NULL CHECK (plan IN ('pro_monthly', 'pro_annual')),
  billing_interval         TEXT NOT NULL CHECK (billing_interval IN ('month', 'year')),
  currency                 TEXT NOT NULL,
  status                   TEXT NOT NULL CHECK (status IN ('active', 'past_due', 'on_hold', 'canceled', 'expired')),
  current_period_start     INTEGER NOT NULL,
  current_period_end       INTEGER NOT NULL,
  grace_ends_at            INTEGER,
  cancel_at                INTEGER,
  canceled_at              INTEGER,
  ended_at                 INTEGER,
  last_webhook_at          INTEGER,
  created_at               INTEGER NOT NULL,
  updated_at               INTEGER NOT NULL
);

CREATE TABLE webhook_events (
  id                TEXT PRIMARY KEY NOT NULL,
  provider          TEXT NOT NULL CHECK (provider = 'dodo'),
  event_id          TEXT NOT NULL UNIQUE,                    -- webhook-id; idempotency
  event_type        TEXT NOT NULL,
  payload_json      TEXT NOT NULL,                           -- redacted if needed
  signature_verified INTEGER NOT NULL CHECK (signature_verified IN (0, 1)),
  attempts          INTEGER NOT NULL DEFAULT 1 CHECK (attempts >= 1),
  received_at       INTEGER NOT NULL,
  processed_at      INTEGER,
  last_error        TEXT
);

CREATE TABLE fx_rates (
  id            TEXT PRIMARY KEY NOT NULL,
  base_currency TEXT NOT NULL,
  quote_currency TEXT NOT NULL,
  rate          TEXT NOT NULL,                               -- decimal string: base units per 1 quote unit
  as_of_date    TEXT NOT NULL,                               -- ISO date from Frankfurter
  source        TEXT NOT NULL CHECK (source IN ('frankfurter', 'manual')),
  providers_json TEXT,                                       -- expand=providers attribution; NULL for manual
  fetched_at    INTEGER NOT NULL,
  created_at    INTEGER NOT NULL
);

CREATE TABLE product_events (
  id          TEXT PRIMARY KEY NOT NULL,
  workspace_id TEXT,                                         -- nullable; no FK per §6.2
  user_id     TEXT,                                          -- nullable; no FK per §6.2
  name        TEXT NOT NULL,
  props_json  TEXT NOT NULL,                                 -- no PII
  created_at  INTEGER NOT NULL
);

-- ===========================================================================
-- Indexes — §6.4 in order, then §6.1 FK coverage
-- ===========================================================================

-- §6.4: partial unique constraints (the three hard database limits)
CREATE UNIQUE INDEX idx_workspaces_owner_active
  ON workspaces(owner_user_id) WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX idx_approval_links_one_active
  ON approval_links(change_request_id) WHERE status = 'active';

CREATE UNIQUE INDEX idx_subscriptions_ws_live
  ON subscriptions(workspace_id) WHERE status IN ('active', 'past_due', 'on_hold');

-- §6.4: composite and search indexes
CREATE INDEX idx_clients_workspace_archived
  ON clients(workspace_id, archived_at);

CREATE INDEX idx_engagements_workspace_client_status
  ON engagements(workspace_id, client_id, status);

CREATE INDEX idx_engagement_allowances_engagement_status_sort
  ON engagement_allowances(engagement_id, status, sort_order);

CREATE UNIQUE INDEX idx_engagement_allowances_engagement_label
  ON engagement_allowances(engagement_id, label);

CREATE UNIQUE INDEX idx_billing_periods_engagement_start
  ON billing_periods(engagement_id, period_start);

CREATE UNIQUE INDEX idx_billing_period_allowances_period_allowance
  ON billing_period_allowances(billing_period_id, allowance_id);

CREATE INDEX idx_usage_entries_ws_eng_allowance_occurred
  ON usage_entries(workspace_id, engagement_id, allowance_id, occurred_on);

CREATE INDEX idx_usage_entries_ws_period
  ON usage_entries(workspace_id, billing_period_id);

CREATE UNIQUE INDEX idx_engagement_versions_allowance_version
  ON engagement_versions(allowance_id, version_no);

CREATE UNIQUE INDEX idx_revision_rounds_allowance_round
  ON revision_rounds(allowance_id, round_no);

CREATE INDEX idx_change_requests_ws_eng_status
  ON change_requests(workspace_id, engagement_id, status);

CREATE INDEX idx_change_requests_ws_period_allowance
  ON change_requests(workspace_id, billing_period_id, allowance_id);

-- approval_links(token_hash) unique is declared inline on the column above.
CREATE INDEX idx_approval_links_expires_status
  ON approval_links(expires_at, status);

-- approval_decisions(change_request_id) unique is declared inline on the column above.
CREATE INDEX idx_blockers_ws_eng_resolved
  ON blockers(workspace_id, engagement_id, resolved_on);

CREATE INDEX idx_attachments_ws_eng_status
  ON attachments(workspace_id, engagement_id, status);

-- webhook_events(event_id) unique is declared inline on the column above.
CREATE INDEX idx_product_events_name_created
  ON product_events(name, created_at);

-- §6.1: every foreign key has an index. These cover FK columns that are not
-- the leading column of one of the §6.4 indexes.
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_workspaces_owner_user_id ON workspaces(owner_user_id);
CREATE INDEX idx_workspace_members_user_id ON workspace_members(user_id);
CREATE INDEX idx_engagements_client_id ON engagements(client_id);
CREATE INDEX idx_engagement_allowances_workspace_id ON engagement_allowances(workspace_id);
CREATE INDEX idx_billing_periods_workspace_id ON billing_periods(workspace_id);
CREATE INDEX idx_billing_period_allowances_workspace_id ON billing_period_allowances(workspace_id);
CREATE INDEX idx_billing_period_allowances_allowance_id ON billing_period_allowances(allowance_id);
CREATE INDEX idx_usage_entries_billing_period_id ON usage_entries(billing_period_id);
CREATE INDEX idx_usage_entries_allowance_id ON usage_entries(allowance_id);
CREATE INDEX idx_usage_entries_created_by ON usage_entries(created_by);
CREATE INDEX idx_engagement_versions_workspace_id ON engagement_versions(workspace_id);
CREATE INDEX idx_engagement_versions_engagement_id ON engagement_versions(engagement_id);
CREATE INDEX idx_engagement_versions_created_by ON engagement_versions(created_by);
CREATE INDEX idx_revision_rounds_workspace_id ON revision_rounds(workspace_id);
CREATE INDEX idx_revision_rounds_engagement_id ON revision_rounds(engagement_id);
CREATE INDEX idx_revision_rounds_allowance_id ON revision_rounds(allowance_id);
CREATE INDEX idx_revision_rounds_created_by ON revision_rounds(created_by);
CREATE INDEX idx_change_requests_allowance_id ON change_requests(allowance_id);
CREATE INDEX idx_change_requests_billing_period_id ON change_requests(billing_period_id);
CREATE INDEX idx_change_requests_created_by ON change_requests(created_by);
CREATE INDEX idx_change_requests_approved_via_link ON change_requests(approved_via_link_id);
CREATE INDEX idx_approval_links_change_request_id ON approval_links(change_request_id);
CREATE INDEX idx_approval_links_created_by ON approval_links(created_by);
CREATE INDEX idx_approval_links_revoked_by ON approval_links(revoked_by);
CREATE INDEX idx_approval_decisions_workspace_id ON approval_decisions(workspace_id);
CREATE INDEX idx_approval_decisions_approval_link_id ON approval_decisions(approval_link_id);
CREATE INDEX idx_blockers_engagement_id ON blockers(engagement_id);
CREATE INDEX idx_attachments_change_request_id ON attachments(change_request_id);
CREATE INDEX idx_attachments_uploaded_by ON attachments(uploaded_by);
CREATE INDEX idx_subscriptions_workspace_id ON subscriptions(workspace_id);
CREATE INDEX idx_audit_events_workspace_id ON audit_events(workspace_id);
CREATE INDEX idx_audit_events_actor_user_id ON audit_events(actor_user_id);
```

## How the §6.4 unique constraints map to DDL

| §6.4 constraint | DDL mechanism |
|---|---|
| `workspaces(owner_user_id)` where `deleted_at IS NULL` | `CREATE UNIQUE INDEX idx_workspaces_owner_active ... WHERE deleted_at IS NULL` |
| `approval_links(change_request_id)` where `status = 'active'` | `CREATE UNIQUE INDEX idx_approval_links_one_active ... WHERE status = 'active'` |
| `subscriptions(workspace_id)` where `status IN ('active','past_due','on_hold')` | `CREATE UNIQUE INDEX idx_subscriptions_ws_live ... WHERE status IN (...)` |
| `engagement_allowances(engagement_id, label)` | `CREATE UNIQUE INDEX idx_engagement_allowances_engagement_label` (workspace-scoped transitively through `engagement_id`) |
| `billing_periods(engagement_id, period_start)` | `CREATE UNIQUE INDEX idx_billing_periods_engagement_start` |
| `billing_period_allowances(billing_period_id, allowance_id)` | `CREATE UNIQUE INDEX idx_billing_period_allowances_period_allowance` |
| `engagement_versions(allowance_id, version_no)` | `CREATE UNIQUE INDEX idx_engagement_versions_allowance_version` |
| `revision_rounds(allowance_id, round_no)` | `CREATE UNIQUE INDEX idx_revision_rounds_allowance_round` |
| `approval_decisions(change_request_id)` | inline `UNIQUE` on the column |
| `approval_links(token_hash)`, `webhook_events(event_id)`, `sessions(token_hash)`, `users.google_sub`, `users.email`, `attachments.object_key`, `subscriptions.provider_subscription_id` | inline `UNIQUE` on each column |

## Invariant → column mapping (§4.6, §6.5, §6.10)

| Rule | Where it is represented |
|---|---|
| Multiple allowances, one per `(label)` per engagement | `engagement_allowances`, unique index on `(engagement_id, label)`; no single allowance on `engagements` |
| Additive / latest / cumulative | `engagement_allowances.measurement_mode` + unit mapping `CHECK`; `usage_entries` / `engagement_versions` / `revision_rounds` are separate tables |
| Latest-wins never sums versions | only `engagement_versions` with max `version_no` feeds `billing_period_allowances.base_used_qty`; unique `(allowance_id, version_no)` |
| Cumulative rounds count once | `revision_rounds` non-deleted rows; unique `(allowance_id, round_no)` |
| Automatic overage is informational only | `billing_period_allowances.unbilled_overage_qty` / `unbilled_overage_amount_minor` are estimate fields; no billable row is generated from them |
| Only approved change requests are billable | `change_requests.status = 'approved'` + `approved_amount_minor`; `billable_total` is computed from those rows only |
| Approved amount immutable | `approved_amount_minor` / `approved_qty` fixed at approval; corrections create a new `change_requests` row; terminal statuses are enforced in the app |
| Coverage cannot exceed approval | `CHECK (approved_qty IS NULL OR covers_overage_qty <= approved_qty)` plus §4.6's capping/flag-at-review behaviour in application code |
| Coverage is period-scoped | one `change_requests` row carries `allowance_id` + `billing_period_id` + `engagement_id`; coverage is never stored globally |
| Declined/cancelled contribute zero | status filter in the summary query; no DDL override |
| No double counting | one `covers_overage_qty` per approved change request, applied to the same period's `covered_overage_qty`; base usage and extras live in different tables |
| Closed periods frozen | `billing_periods.status`, `closed_at`, `reopened_at`, `reopen_count`; mutation guard in API |
| Regenerable approval links, at most one active | `approval_links` history + partial unique index on `status = 'active'`; `token_hash` unique; raw token never stored |
| Immutable decision, one per change request | `approval_decisions.change_request_id UNIQUE`; `decision` enum CHECK; `decided_at` |
| Trial owned by user, never reset | `users.trial_started_at` / `trial_ends_at` only; no trial subscription row |
| One active workspace per user | partial unique index on `workspaces(owner_user_id) WHERE deleted_at IS NULL` |
| One live subscription per workspace | partial unique index on `subscriptions(workspace_id) WHERE status IN ('active','past_due','on_hold')` |
| Paid outranks trial | entitlement resolution reads `subscriptions` first, then `users.trial_ends_at` (pure function in app; no stored `isPro` flag) |
| FX snapshot explicit | `fx_rate_to_base` / `fx_as_of_date` / `fx_source` on `engagements`, `billing_period_allowances`, `change_requests`, and the shared `fx_rates` cache; all decimal `TEXT` |

## Decisions to confirm

These are assumptions or interpretations carried from `TASKPRO.md`. None changes the table or column set.

1. **Timestamp representation.** Chosen: `INTEGER` epoch milliseconds, UTC, for every `*_at` field, with ISO date `TEXT` for `*_date` / `*_on` fields. §6.1 permits ISO strings or epoch ms but requires one choice; epoch ms is the stated SQLite choice. Drizzle mapping should use plain integers (or `timestamp_ms` mode) consistently. Confirm that no API DTO requires ISO string timestamps from storage.
2. **Primary region.** Unchanged `[Assumption]` from §5.5: `aws-eu-west-1` (Ireland), revisit after the first 20 workspaces; move to `aws-ap-south-1` if the first cohort is India-heavy. This has no schema impact but is recorded here as the region the DDL is intended for.
3. **ID generation.** IDs are `TEXT` ULID/UUIDv7 generated server-side; they are `NOT NULL` with no database default. If we later want DB-side defaults, that requires a migration and a decision entry.
4. **No timestamp defaults.** SQLite `DEFAULT` cannot portably express "now in epoch ms", so `created_at` / `updated_at` / `computed_at` are supplied by the application. This also keeps Drizzle's generated migrations deterministic.
5. **Boolean and enum enforcement.** `CHECK` constraints mirror the enumerations and 0/1 flags written in §6.2 (plus the explicit unit→mode mapping and non-negative quantities). They are a second line of defence; Zod request validation (§5.4) remains authoritative. If `drizzle-kit` generation prefers to omit CHECKs, they can be dropped without changing any column.
6. **Single-column UNIQUE vs index.** Inline `UNIQUE` constraints create the backing SQLite indexes for `token_hash`, `event_id`, `google_sub`, `email`, `object_key`, `provider_subscription_id`, and `approval_decisions.change_request_id`; separate `CREATE UNIQUE INDEX` statements are used only for composite or partial constraints. This is a one-to-one mapping with §6.4, no duplicate indexes.
7. **Nullable profile fields.** `users.email`, `users.name`, and `users.avatar_url` are nullable so account deletion can scrub them in place while retaining `google_sub` (or its keyed hash) as required by §6.10. §6.2 does not mark them "Nullable", so confirm this is the intended deletion model; the alternative is deleting the user row and adding an unlisted tombstone table, which this draft deliberately does not invent.
8. **Engagement FX fields are NOT NULL.** §6.2 lists `engagements.fx_rate_to_base`, `fx_as_of_date`, and `fx_source` without "Nullable", so an engagement needs an FX snapshot at creation. The resolver must use the last known rate or a manual override (§6.7, §5.9). If a brand-new workspace has no cached rate yet, these three columns must become nullable — confirm before Sprint 1 implementation.
9. **Change-request and period FX fields are nullable.** A draft change request has no approval-time FX snapshot yet, and §6.2 explicitly marks `billing_period_allowances.fx_rate_to_base` / `fx_as_of_date` as Nullable. `fx_source` is made nullable in both tables to stay consistent with a missing snapshot (§6.2 does not mark it Nullable). Confirm.
10. **`approved_via_link_id` is not a foreign key.** §6.2 does not mark it FK, and making it one would create a cycle with `approval_links.change_request_id`. It is a logical reference validated by the application and indexed (`idx_change_requests_approved_via_link`). Same treatment for `audit_events.actor_user_id` (nullable, app-supplied) — it is nullable but *is* declared FK with `ON DELETE SET NULL` because audit rows must survive user deletion; confirm if the app instead wants no FK there.
11. **Deletion behaviour.** All `workspace_id` FKs use `ON DELETE CASCADE` to implement §6.5 ("deleting a workspace deletes all tenant rows"). `engagements.client_id` uses `ON DELETE RESTRICT` to implement §7.4 ("hard delete only if no engagements"). `created_by` / `uploaded_by` use `RESTRICT` because users are scrubbed in place, not hard-deleted; nullable user references (`revoked_by`, `actor_user_id`) use `SET NULL`. Confirm these cascade choices with the migration review.
12. **Attachment checksum is nullable.** A pending attachment row is created before the upload is confirmed (§5.6), so `checksum` cannot be populated at insert time. §6.2 does not mark it Nullable; confirm that filling it at confirm is acceptable.
13. **Approval link expiry.** `expires_at` stores epoch ms; the 30-day default and 90-day maximum (§6.9) are application rules, not DDL defaults, because a SQLite default cannot compute a relative timestamp deterministically. The daily sweep plus lazy read checks enforce expiry.
14. **Coverage excess is flagged, not rejected.** The `CHECK` only enforces `covers_overage_qty <= approved_qty`. The cap against current overage and the manual-review flag for later corrections (§4.6 invariants 5–7) are computed in application code; the schema intentionally does not try to encode a mutable derived total.
15. **Rounding.** `requested_amount_minor`, `unbilled_overage_amount_minor`, and base-currency conversions are computed with the existing half-up money helper before insert. No SQL float arithmetic and no `REAL` columns are used anywhere.
16. **Carry scope.** `billing_period_allowances.opening_carry_qty` belongs to one `(billing_period_id, allowance_id)` pair, so hours never carry into requests and words never carry into rounds (§4.6 invariant 14). The `next_opening_carry` computation stays in application code.
17. **Shared tables have no tenant FK.** `fx_rates` and `webhook_events` are global by design; `product_events.workspace_id` / `user_id` are nullable and deliberately not FK-constrained per §6.2, so analytics rows can outlive the tenant rows they describe.
18. **Journal table excluded.** The `__migrations` journal from §6.6 is tooling state, not a §6.2 domain table, so it is not in this DDL.
