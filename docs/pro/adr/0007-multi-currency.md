# ADR-0007: Multi-currency reporting with cached Frankfurter v2 FX snapshots

- **Status:** Accepted — Sprint 0
- **Owner:** SoloYolo Pro

## Context

Workspaces have a base currency (default USD); engagements carry a currency, and change requests may inherit or override it. Reports must show base-currency equivalents alongside original amounts (§5.9, §6.7). Amounts are integer minor units and mixed currencies are never summed without conversion (§4.6 invariant 12, §6.1).

An FX source is needed without adding a paid vendor. Frankfurter v2 (`https://api.frankfurter.dev`; MIT source `lineofflight/frankfurter`) is free for commercial use, needs no API key, has no monthly quota, permits caching, and has no SLA (§2.6). It returns reference/mid rates, not live trading quotes, so it fits reporting, not tax/accounting compliance (§2.6, §5.9).

## Decision

- Set the workspace base currency at onboarding (default USD), immutable after the first transaction. Each engagement has a currency; each change request inherits or overrides it. Allowance quantities are unit-based and currency-free; only billable amounts carry currency (§5.9, §6.7).
- Store amounts in integer minor units in the original currency. Persist an FX snapshot on each billable record — `fx_rate_to_base`, `fx_as_of_date`, `fx_source` — and compute the base amount as `round(original amount × rate)` at approval or period close. Reports show original currency and base equivalent; never add mixed currencies without conversion (§4.6, §5.9, §6.7).
- Use the **Frankfurter v2 public HTTP API**. Do not vendor or clone the Ruby/Docker Frankfurter repository into this project, and do not self-host the service at launch — that would add a container host and break the zero-cost architecture (§5.9, §5.14).
- Fetch rates in a daily Cron job, not per request. Batch quotes for workspace base currencies, cache them in `fx_rates` with rate, `as_of_date`, `providers_json` (`expand=providers`), and `fetched_at`. `fx_rate_to_base` means base-currency units per 1 quote unit; invert with decimal division, never float arithmetic (§5.9, §5.11, §6.7).
- Fall back to the last known rate with a stale warning; allow a global `manual` override by currency/date that wins for that day. Never invent a rate. Attribute "Exchange rates: Frankfurter (frankfurter.dev)" in reports/CSV and the app's data-source note. The Worker sends only currency codes and dates to Frankfurter (§5.9, §6.7, §8.7).
- Treat this as a reporting feature, not accounting/tax; use a provider-specific query if compliance or audit requires it (§5.9, §16 D-35).
- If the schedule slips, multi-currency totals are the second scope cut: keep the schema fields, use one workspace currency, and hide conversion (§3.3).

## Consequences

**Positive**

- Auditable, reproducible base-currency reporting using persisted snapshots (§4.6, §6.7).
- Zero FX vendor cost, daily caching avoids per-request external calls, and a manual override covers gaps (§2.6, §5.9, §13.7).
- Provider attribution and a stale-rate alert keep the no-SLA source transparent (§5.9, §5.13).

**Negative**

- FX snapshots, rate direction, and reporting add complexity — the recorded tradeoff versus one currency (§5.14).
- No SLA: stale rates are possible; required pairs (especially INR and AED) may be missing from the blended feed (§15, §17).
- A scope-cut candidate if the schedule slips, and unsuitable for tax/accounting compliance (§3.3, §5.9).

## Alternatives rejected

- **One currency only** — rejected at decision lock (§16 D-16); retained only as the scope-cut fallback (§3.3, §5.14).
- **Self-hosting Frankfurter (Ruby/Docker)** — adds a container and breaks the zero-cost architecture; revisit only if an SLA becomes a paid requirement (§5.9, §5.14, §17).
- **Per-request live FX calls or a second paid FX vendor** — rejected in favour of a daily cached job and no new paid vendors (§5.9, §13.7, architecture header).

## Verification / confirmation status

- **[Confirmed]** Frankfurter v2 is free for commercial use, needs no key, has no quota, allows caching, and has no SLA; the public API and MIT source are documented, and rates are reference/mid rates suitable for reporting, not compliance (§2.6).
- **[Assumption]** All required pairs (especially INR, AED, and the eight market currencies) are covered by the blended feed; verify in Sprint 0, otherwise use a provider-specific query or manual override (§2.6, §14, §17).
- **[Open]** Confirm rate direction, `expand=providers`, caching, and failure fallback in the Sprint 0 spike (§14).
- **[Decision]** Multi-currency totals and Frankfurter v2 as the source are locked (§16 D-16, D-34, D-35).

## TASKPRO section references

§2.3, §2.6, §3.3, §4.6, §5.9, §5.11, §5.13, §5.14, §6.1, §6.7, §8.7, §12.4, §13.2, §13.7, §14 (Sprint 0, Sprint 3), §15, §16 (D-16, D-34, D-35), §17.
