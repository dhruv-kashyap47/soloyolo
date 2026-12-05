# SoloYolo Pro — Billing/counting invariant test list (Sprint 0)

**Status:** Sprint 0 deliverable. Tests are specified here **before** any Pro implementation exists (TASKPRO §14, Sprint 0 task “Write the billing/counting invariant test list before implementation”).
**Source of truth:** `TASKPRO.md`, revision 3. Every test below cites its source section.
**Target suites:** Vitest unit tests for pure math/resolvers; Vitest integration tests against local libSQL/Turso for constraints, transactions, and repositories (TASKPRO §12.2). No E2E in Sprint 0 (§14).

> ## MUST FAIL BEFORE IMPLEMENTATION — double-counting regression
>
> **SUM-09** (and its companions **COV-01–COV-12**) is the red-first regression for the bug this document exists to prevent: treating automatic overage as a charge *and* billing the same units through an approved change request. Write SUM-09 first, run it against a deliberately naive summary that adds `unbilled_overage_amount_minor` to `billable_total`, and confirm it **fails** (expect 50000 minor, naive code returns 100000 minor). Do not skip, `.todo`, or weaken the assertion to “greater than zero”. It may only be marked green when `billable_total` equals approved-extra amount only. This is a non-negotiable billing-correctness gate (§3.3, §3.4, §12.2).

---

## 1. How to use this list

- Each test has **ID, name, Given/When/Then, Expected value or rule, Source section**.
- IDs are stable: `SUM-*` summary engine, `COV-*` coverage/approved extras, `PER-*` periods and carry, `FX-*` currency and snapshots, `APR-*` approvals/link lifecycle, `ENT-*` entitlements.
- “Expected” values are exact. Amounts are **integer minor units**; quantities are integers; timestamps are integer epoch ms stored, ISO UTC in JSON (§6.1, §7.1).
- A test that expects a rejection must assert the status **and** that no row was written. Cross-tenant and public-link failures follow §6.8/§7.16 (404 for cross-tenant, 410 gone for dead links, 409 conflict for closed periods/immutable records).
- Section 8 contains the traceability matrix from every §4.6 invariant to test IDs.

### 1.1 Shared fixtures (reuse across tests unless a test overrides them)

| Fixture | Values |
|---|---|
| `W1` | Workspace, base currency `USD`, timezone `UTC`, owner `U1`, trial active. |
| `E1` | Engagement on W1, template `retainer`, `period_type=monthly`, currency `USD`. |
| `A-hours` | Allowance on E1: `unit=minutes`, `mode=additive`, `included_qty=2400` (40 h), `rate_basis_qty=60`, `overage_rate_minor=10000` ($100/h), rollover enabled, `rollover_cap_qty=600`. |
| `A-req` | Allowance on E1: `unit=requests`, `mode=additive`, `included_qty=10`, `rate_basis_qty=1`, `overage_rate_minor=2500`, no rollover. |
| `P1`, `P2` | E1 periods `2026-01-01…2026-01-31` and `2026-02-01…2026-02-28`, both `open`. |
| `E2` | Fixed-scope engagement on W1, currency `USD`. |
| `A-words` | E2: `words`, `latest`, `included_qty=10000`, `rate_basis_qty=1000`, `overage_rate_minor=1500`. |
| `A-rounds` | E2: `rounds`, `cumulative`, `included_qty=2`, `rate_basis_qty=1`, `overage_rate_minor=5000`. |
| `A-slides` | Deck engagement E3: `slides`, `latest`, `included_qty=30`, `rate_basis_qty=1`, `overage_rate_minor=2500`. |
| `CR-5h` | Change request on `A-hours`/`P1`: `requested_qty=300`, `rate_minor=10000`, `rate_basis_qty=60`, `requested_amount_minor=50000`, `covers_overage_qty=300`. |
| `now` | Fixed clock at `2026-01-15T12:00:00Z` for all entitlement/expiry tests. |

---

## 2. Module: Summary engine (`SUM-*`)

### SUM-01 — Additive usage sums only non-deleted entries
- **Given:** `A-hours` in `P1` with entries 25, 35, and 15 minutes; the 15-minute entry has `deleted_at` set.
- **When:** The period summary is computed.
- **Then:** `base_used_qty` is the sum of live entries only.
- **Expected:** `base_used_qty=60` (not 75); `remaining_qty=2340`.
- **Source:** TASKPRO §4.6 (definitions: additive = sum of usage entries); §6.5 (Counting).

### SUM-02 — Latest-wins words use newest version, never the sum
- **Given:** `A-words` versions v1=1000, v2=1200, v3=900 words.
- **When:** Summary is computed.
- **Then:** The newest version replaces the previous delivered count.
- **Expected:** `base_used_qty=900`, not 3100; older versions remain in history.
- **Source:** TASKPRO §4.6 invariant 8; §6.5; §10.1 (Calculation).

### SUM-03 — Deleting the latest version recomputes from the new latest
- **Given:** Same versions as SUM-02; v3 is soft-deleted with an audit event.
- **When:** Summary is recomputed.
- **Then:** The new latest version drives the count.
- **Expected:** `base_used_qty=1200`; an `engagement_version.deleted` audit event exists.
- **Source:** TASKPRO §4.6 invariant 8; §6.2 (`engagement_versions`); §7.8.

### SUM-04 — Cumulative rounds count once, ignoring deleted rounds
- **Given:** `A-rounds` rounds 1, 2, 3; round 2 soft-deleted with audit.
- **When:** Summary is computed.
- **Then:** Every non-deleted round counts once.
- **Expected:** `base_used_qty=2`; round numbers remain unique and history is retained.
- **Source:** TASKPRO §4.6 invariant 9; §6.5; §6.2 (`revision_rounds`).

### SUM-05 — Duplicate round number is rejected
- **Given:** `A-rounds` already has `round_no=2`.
- **When:** A second round with `round_no=2` is inserted.
- **Then:** The write fails on the unique constraint.
- **Expected:** 409/conflict, no row inserted; unique `(allowance_id, round_no)` upheld.
- **Source:** TASKPRO §6.2 (`revision_rounds` unique); §6.4.

### SUM-06 — Base overage and remaining are clamped at zero
- **Given:** `A-hours` `included_qty=2400`, `opening_carry_qty=0`, `base_used_qty=2700`.
- **When:** Summary is computed.
- **Then:** `base_overage = max(0, used − allowance)`; remaining is clamped.
- **Expected:** `base_overage_qty=300`; `remaining_qty=0`; no negative quantity anywhere.
- **Source:** TASKPRO §4.6 (definitions); §6.5 (Periods and amounts: “Overage quantities are never negative”).

### SUM-07 — Worked example: 45 h used, 5 h approved → $500 billable, no double charge
- **Given:** `A-hours` 2400 included, `base_used_qty=2700`; `CR-5h` approved with `approved_qty=300`, `covers_overage_qty=300`, `approved_amount_minor=50000`.
- **When:** Summary is computed.
- **Then:** Covered overage is removed from unbilled; only the approved amount is billable.
- **Expected:** `base_overage_qty=300`; `covered_overage_qty=300`; `unbilled_overage_qty=0`; `approved_extra_qty=300`; `approved_extra_amount_minor=50000`; `billable_total_minor=50000`; no $500 automatic-overage charge.
- **Source:** TASKPRO §4.6 (Worked example); invariant 1.

### SUM-08 — Worked example: 45 h used, no change request → $0 billable
- **Given:** Same usage as SUM-07; **no** change request.
- **When:** Summary is computed.
- **Then:** Overage is shown as an estimate only.
- **Expected:** `unbilled_overage_qty=300`; `unbilled_overage_amount_minor=50000` (informational); `billable_total_minor=0`.
- **Source:** TASKPRO §4.6 (Worked example); invariant 2.

### SUM-09 — **MUST FAIL BEFORE IMPLEMENTATION:** double-counting regression
- **Given:** Same state as SUM-07, plus the informational overage estimate of 50000 minor.
- **When:** A naive implementation computes `billable_total = approved_extra_amount + unbilled_overage_amount`.
- **Then:** The regression assertion must reject that result.
- **Expected:** `billable_total_minor=50000` (not 100000, not 0). Test must be **red** before implementation; see the red-first note at the top of this document.
- **Source:** TASKPRO §4.6 invariants 1–2 and Worked example; §3.3 (“never cut … no-double-counting invariants”); §5.14 (Approval-only overage).

### SUM-10 — Per-allowance separation: hours and requests do not mix
- **Given:** `A-hours` used 2700; `A-req` used 12.
- **When:** Engagement summary is computed.
- **Then:** Each allowance has its own card/totals; no combined total across different units.
- **Expected:** Hours: overage 300 min, estimate 50000 minor; Requests: overage 2, estimate 5000 minor; no hours+requests aggregate quantity.
- **Source:** TASKPRO §4.6 invariant 6; §10.3 (Calculation: “No combined total across different units”).

### SUM-11 — Base usage is never the billing record for extra work
- **Given:** `CR-5h` approved.
- **When:** The change request is approved and the summary is recomputed.
- **Then:** No `usage_entries` row is created for the extra work.
- **Expected:** `usage_entries` count against `A-hours`/`P1` unchanged; billing comes only from `change_requests`.
- **Source:** TASKPRO §4.6 invariant 10; §6.2 (`usage_entries` note); §6.5.

### SUM-12 — Requested amount uses ceil on billing units, no intermediate float
- **Given:** `requested_qty=61`, `rate_basis_qty=60`, `rate_minor=10000`; also an exact case 60 and a zero case.
- **When:** Amounts are computed.
- **Then:** `requested_amount_minor = ceil(qty / basis) × rate`.
- **Expected:** 61 → 20000 minor; 60 → 10000 minor; 0 → 0; computation with decimal/integer math only.
- **Source:** TASKPRO §4.6 (definitions); invariant 11; §6.1 (no floats).

### SUM-13 — Approved amount is recomputed at approval and then fixed
- **Given:** `CR-5h` requested 300 units @ 10000/60 → 50000 minor; client approves `approved_qty=240`.
- **When:** Approval is recorded.
- **Then:** Amount is recomputed from approved quantity, not copied from requested.
- **Expected:** `approved_amount_minor=40000` and immutable thereafter; `requested_amount_minor` stays 50000 for history.
- **Source:** TASKPRO §4.6 (definitions, invariant 3); §6.2 (`change_requests`).

### SUM-14 — All money is integer minor units with explicit currency
- **Given:** Prices `$9.99`, `$0.005`, and a computed `-0` result.
- **When:** Values are persisted/displayed.
- **Then:** Money helper uses half-up at the cent; zero is normalized.
- **Expected:** 999 minor; 1 minor for `0.005` half-up at cent where applicable; `0`, never `-0`; every amount paired with an ISO 4217 code.
- **Source:** TASKPRO §3.2; §6.1; §4.6 invariant 12; `src/lib/finance/money.ts` (`Decimal.ROUND_HALF_UP`).

### SUM-15 — Rounding happens once; estimate is not re-rounded
- **Given:** `unbilled_overage_qty=61` on `A-hours`.
- **When:** Estimate and CR amount are computed.
- **Then:** Ceil to whole billing units once; no float division producing cents like 10166.67.
- **Expected:** `unbilled_overage_amount_minor=20000`; repeated recomputation yields the identical value; `computed_at` updates.
- **Source:** TASKPRO §4.6 invariant 11; §6.2 (`billing_period_allowances.unbilled_overage_amount_minor`).

### SUM-16 — Unit→measurement-mode mapping is enforced on writes
- **Given:** Attempts to (a) save an `engagement_versions` row on `A-hours`, (b) log a `revision_rounds` row on `A-words`, (c) log additive `usage_entries` on `A-rounds`.
- **When:** Each write is submitted.
- **Then:** All are rejected; allowed mappings only: minutes/requests→additive, words/slides→latest, rounds→cumulative.
- **Expected:** 400 `validation_failed` for each; no rows written.
- **Source:** TASKPRO §6.2 (`engagement_allowances` allowed mappings); §6.5 (Counting).

### SUM-17 — Repeated summary computation is stable
- **Given:** A period with mixed usage, versions, rounds, and one approved CR.
- **When:** Summary is computed twice with no intervening writes.
- **Then:** Output is identical (including flags and currency grouping).
- **Expected:** Deep-equal results; only `computed_at` may advance.
- **Source:** TASKPRO §6.2 (`billing_period_allowances.computed_at`); §4.6 (all invariants are pure functions of persisted state).

---

## 3. Module: Coverage and approved extras (`COV-*`)

### COV-01 — Coverage cannot exceed approved quantity
- **Given:** `CR-5h` with `approved_qty=300`.
- **When:** A decision or update sets `covers_overage_qty=301`.
- **Then:** Write is rejected by validation and DB constraint.
- **Expected:** 400/409; `covers_overage_qty` stays ≤ `approved_qty`; no mutation.
- **Source:** TASKPRO §4.6 invariant 5; §6.2 (`covers_overage_qty` 0..approved_qty); §6.5.

### COV-02 — Coverage effect is capped at current overage; excess is flagged, not rejected
- **Given:** `A-hours` `base_overage_qty=300`; approved CR has `covers_overage_qty=480` (≤ its `approved_qty=480`).
- **When:** Summary is computed.
- **Then:** Coverage is capped to 300 for `unbilled_overage`; over-coverage of 180 is flagged for manual review; decision is accepted.
- **Expected:** `unbilled_overage_qty=0`; `over_covered_qty=180`; `review_flag=true`; CR status remains `approved`.
- **Source:** TASKPRO §4.6 invariant 5; §6.5 (“excess coverage is flagged, not rejected”); §6.9 (Decision).

### COV-03 — Later correction does not rewrite an approval (over-coverage flag)
- **Given:** `CR-5h` approved with coverage 300 and amount 50000; a usage correction then reduces `base_used_qty` to 2400.
- **When:** Summary is recomputed.
- **Then:** Approved amount and quantity stay; no silent refund or extra charge.
- **Expected:** `base_overage_qty=0`; `unbilled_overage_qty=0`; `approved_amount_minor=50000`; `billable_total_minor=50000`; `over_covered_qty=300`; `review_flag=true`.
- **Source:** TASKPRO §4.6 invariant 7; §6.5; §6.9 (Decision freezes coverage).

### COV-04 — Coverage is scoped to the allowance line
- **Given:** `A-hours` has 300 min overage; `A-req` has overage 2; a CR is created on `A-req`.
- **When:** Coverage is applied.
- **Then:** It reduces only `A-req` unbilled overage; hours overage is untouched.
- **Expected:** Hours `unbilled_overage_qty=300`; Requests `unbilled_overage_qty=0` with approved coverage 2; CR unit must equal `A-req.unit`.
- **Source:** TASKPRO §4.6 invariant 6; §6.5 (Counting: CR `unit`/`allowance_id` must match allowance).

### COV-05 — Coverage is scoped to the period
- **Given:** `A-hours` overage 300 in `P1` and 120 in `P2`; approved CR belongs to `P1`.
- **When:** Both period summaries are computed.
- **Then:** Coverage applies only in `P1`.
- **Expected:** `P1.unbilled_overage_qty=0`; `P2.unbilled_overage_qty=120`; no cross-period coverage.
- **Source:** TASKPRO §4.6 invariant 6; §6.2 (`change_requests.billing_period_id` required).

### COV-06 — Coverage is scoped to the engagement
- **Given:** E1 `A-hours` overage 300; E2 `A-words` overage 1000; approved CR on E1.
- **When:** Summaries are computed.
- **Then:** E2's overage is unaffected.
- **Expected:** E1 covered 300; E2 `unbilled_overage_qty=1000`; cross-engagement coverage impossible.
- **Source:** TASKPRO §4.6 invariant 6; §6.8 (tenant/entity scoping).

### COV-07 — Declined change requests never count
- **Given:** A CR with `requested_qty=300`, `covers_overage_qty=300`, `requested_amount_minor=50000` is declined.
- **When:** Summary is computed.
- **Then:** Quantity, coverage, and amount are excluded.
- **Expected:** `approved_extra_qty=0`; `covered_overage_qty=0`; `approved_extra_amount_minor=0`; `unbilled_overage_qty=300`.
- **Source:** TASKPRO §4.6 invariant 4; §6.5.

### COV-08 — Cancelled change requests never count
- **Given:** A pending CR is cancelled by the owner.
- **When:** Summary is computed.
- **Then:** Same exclusions as declined; link history remains.
- **Expected:** Zero contribution to quantity, coverage, and amount; status `cancelled` is terminal.
- **Source:** TASKPRO §4.6 invariant 4; §6.9 (status machine).

### COV-09 — Draft and pending requests do not reduce unbilled overage
- **Given:** A draft CR and a pending CR (active link) each claiming 300 coverage.
- **When:** Summary is computed before any decision.
- **Then:** Only approved CRs contribute.
- **Expected:** `unbilled_overage_qty=300`; `billable_total_minor=0`.
- **Source:** TASKPRO §4.6 (definitions: approved change requests); §6.5.

### COV-10 — Multiple approved CRs sum amounts and coverage without double charging units
- **Given:** `A-hours` overage 300; CR-A approved 120 units/20000 minor/coverage 120; CR-B approved 180 units/30000 minor/coverage 180.
- **When:** Summary is computed.
- **Then:** Amounts sum; coverage sums to exactly the overage.
- **Expected:** `approved_extra_qty=300`; `approved_extra_amount_minor=50000`; `covered_overage_qty=300`; `unbilled_overage_qty=0`; `billable_total_minor=50000`.
- **Source:** TASKPRO §4.6 (definitions, invariant 1); §6.5.

### COV-11 — Two CRs claiming the same overage are capped and flagged
- **Given:** `A-hours` overage 300; both CR-A and CR-B approved with `covers_overage_qty=300`.
- **When:** Summary is computed.
- **Then:** Coverage effect is capped at 300 (no unit charged twice as overage); excess is flagged, not rejected.
- **Expected:** `covered_overage_qty=300` (not 600); `unbilled_overage_qty=0`; `over_covered_qty=300`; `review_flag=true`; both approved amounts remain in `billable_total`.
- **Source:** TASKPRO §4.6 invariants 1, 5, 7; §6.5.

### COV-12 — Create-from-overage prefills exact coverage and only bills on approval
- **Given:** `A-hours` `unbilled_overage_qty=300`.
- **When:** Owner uses “create change request from overage”.
- **Then:** Draft is prefilled from the unbilled quantity; summary changes only after approval.
- **Expected:** Draft `requested_qty=300`, `covers_overage_qty=300`, `requested_amount_minor=50000`; while draft/pending `unbilled_overage_qty=300` and `billable_total_minor=0`; after approval unbilled 0 and billable 50000.
- **Source:** TASKPRO §4.5 (step 13); §10.1/§10.2 (Calculation + Acceptance); §4.6 invariant 1.

### COV-13 — Approved CR is immutable; corrections create a new CR
- **Given:** `CR-5h` is `approved`.
- **When:** PATCH attempts to change `approved_qty`, `approved_amount_minor`, `covers_overage_qty`, `unit`, or `allowance_id`.
- **Then:** All writes are rejected; original decision stays in history.
- **Expected:** 409/conflict on every field; a new CR is created for the correction; original `approval_decisions` row unchanged.
- **Source:** TASKPRO §4.6 invariant 3; §6.5; §6.2 (`change_requests` immutable); §7.9.

### COV-14 — Approved new work with zero overage is billable without reducing overage
- **Given:** `A-hours` has 0 overage; CR approved for 120 new minutes with `covers_overage_qty=0`, amount 20000.
- **When:** Summary is computed.
- **Then:** New work is billable; no overage to offset.
- **Expected:** `approved_extra_amount_minor=20000`; `billable_total_minor=20000`; `unbilled_overage_qty=0`; no flag.
- **Source:** TASKPRO §4.6 (definitions, invariant 2); §4.5 (step 10).

### COV-15 — Coverage for a closed period is recorded against that period on decision
- **Given:** `P1` closed with a still-pending CR; client decides approve on its active link.
- **When:** Decision is recorded.
- **Then:** Amount/coverage are written to `P1`'s `billing_period_allowances`; the closed period stays locked for new writes.
- **Expected:** `P1.approved_extra_amount_minor` updated; `P1.unbilled_overage_qty` recomputed; no new usage/version/round/CR accepted in `P1`.
- **Source:** TASKPRO §6.5 (Periods and amounts: pending decisions allowed on closed periods); §4.6 invariant 13.

---

## 4. Module: Periods and carry (`PER-*`)

### PER-01 — Every engagement has at least one period
- **Given:** A newly created retainer and a newly created fixed-scope engagement.
- **When:** Periods are initialized.
- **Then:** One monthly period per month / one project period exists.
- **Expected:** ≥1 `billing_periods` row per engagement; `2026-01-01…2026-01-31` for the retainer, single project span for fixed scope.
- **Source:** TASKPRO §6.2 (`billing_periods`); §4.2 (Billing period).

### PER-02 — Duplicate `(engagement_id, period_start)` is rejected
- **Given:** E1 already has `P1` starting `2026-01-01`.
- **When:** Another period with the same start is inserted.
- **Then:** Constraint fails.
- **Expected:** 409/conflict; no row inserted.
- **Source:** TASKPRO §6.2/§6.4 (unique index).

### PER-03 — Closed period blocks new usage, versions, rounds, and change requests
- **Given:** `P1.status=closed`.
- **When:** Each of the four create endpoints is called.
- **Then:** All writes are rejected until an audited reopen.
- **Expected:** 409 `conflict` for all four; no rows created.
- **Source:** TASKPRO §4.6 invariant 13; §6.5; §7.16.

### PER-04 — Closed period still permits decisions on pending CRs
- **Given:** `P1` closed; CR on `P1` is `pending` with an active link.
- **When:** Client approves.
- **Then:** Decision succeeds and is recorded against the closed period (see COV-15).
- **Expected:** 200; CR `approved`; `P1` totals updated; `P1` remains `closed`.
- **Source:** TASKPRO §6.5 (Periods and amounts).

### PER-05 — Audited reopen unlocks and recomputes dependent totals
- **Given:** `P1` closed, `reopen_count=0`, carry already snapshot into `P2`.
- **When:** Owner reopens `P1` with a reason.
- **Then:** Status returns to `open`; audit event written; dependents recompute.
- **Expected:** `status=open`, `reopened_at` set, `reopen_count=1`, `audit_events` has period reopen; `P2.opening_carry_qty` and totals updated.
- **Source:** TASKPRO §4.6 invariant 13; §6.2 (`billing_periods.reopen_count`); §7.5.

### PER-06 — Allowance terms editable only while open with no recorded usage
- **Given:** `P1` open with no usage/versions/rounds on `A-hours`; a second allowance has usage.
- **When:** Terms are patched on each.
- **Then:** First succeeds; second fails.
- **Expected:** 200 with new `included_qty`; 409 for the used allowance; changes after that require audited reopen or a new allowance line.
- **Source:** TASKPRO §6.5 (Periods and amounts); §7.6.

### PER-07 — Carry uses included + opening carry, capped per allowance
- **Given:** `A-hours` `included_qty=2400`, `opening_carry_qty=600`, `base_used_qty=2100`, cap 600.
- **When:** Period closes and carry is computed.
- **Then:** `next_opening_carry = min(max(0, included + opening − used), cap)`.
- **Expected:** `available=3000`; `remaining=900`; `next_opening_carry=600`.
- **Source:** TASKPRO §4.6 invariant 14; §10.2 (Calculation).

### PER-08 — Overage produces zero carry
- **Given:** `A-hours` 2400 included, 0 carry, 2700 used, cap 600.
- **When:** Carry is computed.
- **Then:** No positive remaining; carry is zero.
- **Expected:** `base_overage_qty=300`; `next_opening_carry=0`.
- **Source:** TASKPRO §4.6 invariant 14; §6.5.

### PER-09 — Rollover disabled means zero carry
- **Given:** `A-req` with 10 included, 4 used, `rollover_enabled=0`.
- **When:** Carry is computed.
- **Then:** Unused quantity does not carry.
- **Expected:** `next_opening_carry=0` despite `remaining_qty=6`.
- **Source:** TASKPRO §4.6 invariant 14; §6.2 (`rollover_enabled`).

### PER-10 — Carry never crosses allowance lines or units
- **Given:** `A-hours` unused 600 min; `A-req` used 12; `A-words` unused 2000; `A-rounds` used 3 of 2.
- **When:** Carry is computed for all lines.
- **Then:** Each allowance carries only its own remaining within its cap; fixed-scope rounds do not receive words.
- **Expected:** Hours carry 600; Requests carry 0; Words carry 0 (fixed scope / no rollover); Rounds carry 0; no unit conversion anywhere.
- **Source:** TASKPRO §4.6 invariant 14 (“Hours never carry into requests, and words never carry into rounds”).

### PER-11 — Carry is snapshotted as the next period's opening
- **Given:** `P1` closed with computed carry 600 on `A-hours`; `P2` not yet initialized.
- **When:** `P2` allowance row is created.
- **Then:** Opening carry is copied into `billing_period_allowances`.
- **Expected:** `P2.opening_carry_qty=600`; `P2.base_allowance=3000` for the period; reopening `P1` updates the snapshot (PER-05).
- **Source:** TASKPRO §4.6 (definitions, invariant 14); §6.2 (`opening_carry_qty` from prior period).

### PER-12 — Period boundaries use ISO dates in UTC
- **Given:** `P1` ends `2026-01-31`, `P2` starts `2026-02-01`.
- **When:** Usage is logged on `2026-01-31` and `2026-02-01`.
- **Then:** Each entry lands in its own period.
- **Expected:** `P1.base_used_qty` includes the 31 Jan entry only; `P2.base_used_qty` includes the 1 Feb entry only.
- **Source:** TASKPRO §6.1 (timestamps UTC, dates ISO); §3.2.

### PER-13 — Overage is never negative
- **Given:** `base_used_qty=100` against an allowance of 2400+0.
- **When:** Summary is computed.
- **Then:** Overage clamps to zero rather than going negative.
- **Expected:** `base_overage_qty=0`; `unbilled_overage_qty=0`; `unbilled_overage_amount_minor=0`.
- **Source:** TASKPRO §6.5 (Periods and amounts); §4.6 (definitions).

### PER-14 — Usage edits/deletes are blocked in closed periods
- **Given:** `P1` closed; usage entry created earlier.
- **When:** PATCH and DELETE are attempted.
- **Then:** Both are rejected until audited reopen.
- **Expected:** 409; entry unchanged; no audit of a successful edit.
- **Source:** TASKPRO §7.7; §6.5.

### PER-15 — Soft-deleted usage is audited and excluded from totals
- **Given:** `P1` open; a 30-minute entry on `A-hours`.
- **When:** Owner soft-deletes it.
- **Then:** `deleted_at` set; audit event written; totals recomputed.
- **Expected:** `base_used_qty` decreases by 30; audit event present; cross-period entries never counted.
- **Source:** TASKPRO §6.1 (soft delete); §7.7; §6.5.

### PER-16 — Archived allowance still supports entries from a closed period
- **Given:** `A-hours` archived after `P1` closed; historical usage/CR rows reference it.
- **When:** Historical summary and CSV are generated.
- **Then:** The allowance remains resolvable for existing rows; no new writes are allowed against it.
- **Expected:** Historical totals intact; new write on archived allowance returns 409.
- **Source:** TASKPRO §6.5 (Counting: “the allowance may be archived after the period closes”).

---

## 5. Module: FX and currency snapshots (`FX-*`)

### FX-01 — Frankfurter rate direction stored as base units per 1 quote unit
- **Given:** Workspace base `USD`; engagement `EUR`; daily job receives Frankfurter `base=USD&quotes=EUR` with rate `1.08`.
- **When:** Rate is cached.
- **Then:** Stored rate is base (USD) per 1 EUR, without inversion.
- **Expected:** `fx_rates.rate="1.08"`, `source="frankfurter"`, `as_of_date` set, `providers_json` stored.
- **Source:** TASKPRO §5.9; §6.7; §6.2 (`fx_rates`).

### FX-02 — Inverse direction is normalized with decimal division, not floats
- **Given:** Workspace base `EUR`; engagement `USD`; Frankfurter returns `1.25` USD per 1 EUR (quote per base).
- **When:** Rate is normalized for storage.
- **Then:** `fx_rate_to_base = 1 / 1.25` computed with decimal division.
- **Expected:** Stored `fx_rate_to_base="0.8"` (EUR per 1 USD); no float artifact, no accidental inverse.
- **Source:** TASKPRO §5.9 (Rate direction); §6.7; §6.1 (decimal strings).

### FX-03 — Rates are fetched by the daily job, never per request
- **Given:** Cached rate for the workspace base currency exists.
- **When:** `GET /fx/rates?base=USD&quotes=EUR` is called 10 times.
- **Then:** No outbound Frankfurter call occurs.
- **Expected:** 0 external fetches; response contains cached rate, `as_of_date`, provider attribution.
- **Source:** TASKPRO §5.9 (daily job); §5.11; §7.3.

### FX-04 — FX snapshot at approval is immutable
- **Given:** EUR CR 50000 minor approved with snapshot `rate="1.08"`, `as_of_date=2026-01-15`, `source=frankfurter`.
- **When:** The cached rate changes to 1.10 the next day and summary is recomputed.
- **Then:** Approved base amount uses the persisted snapshot.
- **Expected:** `base_amount_minor=54000` before and after; snapshot fields on the CR unchanged.
- **Source:** TASKPRO §5.9; §6.7; §4.6 invariant 12.

### FX-05 — Mixed currencies are grouped and converted, never summed raw
- **Given:** USD approved CR 10000 minor; EUR approved CR 50000 minor with snapshot 1.08.
- **When:** Report totals are computed.
- **Then:** Per-currency subtotals plus converted base total are produced.
- **Expected:** `USD:10000`, `EUR:50000`, `base_total_minor=10000+54000=64000`; a naive 10000+50000 raw sum fails.
- **Source:** TASKPRO §4.6 invariant 12; §5.9 (Reports); §6.7.

### FX-06 — Base conversion rounds once at the cent with half-up
- **Given:** Amount 1000 minor; snapshot rate `"1.2345"`.
- **When:** Base amount is computed.
- **Then:** `round(1000 × 1.2345)` = 1234.5 → half-up to 1235 minor.
- **Expected:** `base_amount_minor=1235`; no intermediate float, no second rounding pass.
- **Source:** TASKPRO §5.9 (Base amount = round(original × rate)); §4.6 invariant 11.

### FX-07 — Every billable record carries currency + FX snapshot; CSV exposes it
- **Given:** One approved CR in EUR and one in USD.
- **When:** Summary and CSV are generated.
- **Then:** Each row includes original currency, amount, rate, rate date, source, base amount.
- **Expected:** Columns `currency`, `amount_minor`, `fx_rate`, `base_amount_minor`, `fx_as_of_date`, `fx_source` present and populated.
- **Source:** TASKPRO §5.9; §6.7; §7.14.

### FX-08 — Manual override wins over Frankfurter for the same currency/date
- **Given:** `frankfurter` rate `1.08` and `manual` rate `1.12` for USD→EUR on `2026-01-15`.
- **When:** Resolver is asked for the rate.
- **Then:** Manual source is selected.
- **Expected:** `rate="1.12"`, `source="manual"`, `providers_json=null`; both rows may coexist under the unique key.
- **Source:** TASKPRO §6.2 (`fx_rates` unique + “manual source wins”); §6.7.

### FX-09 — Stale/failed rates fall back with a warning; no rate is invented
- **Given:** Frankfurter fetch fails; last known rate cached `as_of_date=2026-01-10`; `now=2026-01-15`.
- **When:** Report is generated.
- **Then:** Last known rate is used with a stale flag and warning; rate older than 48 h alerts.
- **Expected:** `stale=true`; warning surfaced; rate unchanged; no fabricated value; no silent use without flag.
- **Source:** TASKPRO §5.9 (Fallback); §6.7; §5.13 (stale-rate alert).

### FX-10 — Frankfurter receives only currency codes and dates
- **Given:** A daily FX refresh for workspace W1 with client names/amounts present in the DB.
- **When:** Outbound request is made.
- **Then:** Request URL/body contains only codes and dates.
- **Expected:** No workspace, client, amount, or personal data in the request or logs.
- **Source:** TASKPRO §5.9; §8.7.

### FX-11 — Workspace base currency is immutable after the first transaction
- **Given:** W1 has no billable transaction; W2 has one approved CR.
- **When:** PATCH base currency is attempted on each.
- **Then:** Before first transaction succeeds; after fails.
- **Expected:** W1 can change `USD→EUR`; W2 returns 409/conflict and remains USD.
- **Source:** TASKPRO §5.9; §6.7; §7.3.

### FX-12 — Attribution is displayed in report and CSV
- **Given:** Report/CSV generated from cached Frankfurter rates.
- **When:** Output is inspected.
- **Then:** Attribution string is present.
- **Expected:** “Exchange rates: Frankfurter (frankfurter.dev)” appears in app data-source note, report, and CSV.
- **Source:** TASKPRO §5.9 (Attribution).

---

## 6. Module: Approvals and link lifecycle (`APR-*`)

### APR-01 — Raw token is 256-bit base64url, shown once, stored only as SHA-256
- **Given:** A link is created for `CR-5h`.
- **When:** Response and storage are inspected.
- **Then:** Raw token appears only in the create/rotate response; only its hash is persisted.
- **Expected:** 32 random bytes base64url; `token_hash=sha256(raw)`; `token_prefix` = first 8 chars; no raw token in DB, logs, or history endpoints.
- **Source:** TASKPRO §6.9 (Rules); §8.4; §8.9.

### APR-02 — Default expiry 30 days, maximum 90 days
- **Given:** Requests with no `expires_at`, `+45d`, and `+91d`.
- **When:** Links are created.
- **Then:** Defaults and bounds are enforced.
- **Expected:** `now+30d`; `now+45d` accepted; `+91d` rejected 400.
- **Source:** TASKPRO §6.9 (Rules); §6.2 (`approval_links.expires_at`).

### APR-03 — At most one active link; regeneration revokes old and returns new token once
- **Given:** `CR-5h` has active link L1.
- **When:** Owner rotates/regenerates.
- **Then:** L1 becomes `revoked`, new L2 `active`; old raw token no longer resolves.
- **Expected:** One `active` row per CR (partial unique); old token → 410; new raw token returned once; audit `approval_link.regenerated` (and revoke audit).
- **Source:** TASKPRO §6.9 (States/Rules); §6.2/§6.4 partial unique; §8.4.

### APR-04 — Idempotent create while active; explicit rotate regenerates
- **Given:** Active link L1 exists for `CR-5h`.
- **When:** Two identical `POST /approval-links` calls arrive (same idempotency key), then one with `rotate:true`.
- **Then:** First two return L1 without creating duplicates; third creates L2 and revokes L1.
- **Expected:** 2 link rows total; only L2 active; no duplicate token.
- **Source:** TASKPRO §7.18; §6.9 (Regeneration).

### APR-05 — Revoking an undecided link returns CR to draft
- **Given:** L1 active, CR `pending`, no decision.
- **When:** Owner revokes with a reason.
- **Then:** Link `revoked`; CR returns to `draft`; audit written.
- **Expected:** `approval_links.status=revoked`, `revoked_at/by/reason` set; CR `status=draft`; `approval_link.revoked` audit.
- **Source:** TASKPRO §6.9 (Rules + status machine); §6.5.

### APR-06 — Revoking a consumed link conflicts and cannot change the decision
- **Given:** L1 consumed by an approval.
- **When:** Revoke is attempted.
- **Then:** Rejected; decision remains.
- **Expected:** 409/conflict; `approval_decisions` row unchanged; no revoke audit.
- **Source:** TASKPRO §6.9 (Rules); §4.6 invariant 3.

### APR-07 — Expired/revoked links return 410 with no CR data; pending CR returns to draft
- **Given:** L1 past `expires_at` but cron has not run; a second link is explicitly revoked.
- **When:** Public GET is made with each token.
- **Then:** Lazy expiry check applies; generic gone response with no change-request payload.
- **Expected:** 410 “This link is no longer active” for both; no title/amount/workspace data; pending CR becomes `draft`; `approval_link.expired` audit for the cron/lazy transition.
- **Source:** TASKPRO §6.9 (Rules); §5.11 (expiry sweep); §7.10; §8.4.

### APR-08 — Approve on an active link consumes link and creates immutable decision
- **Given:** L1 active, non-expired; CR `pending`; `covers_overage_qty=300`.
- **When:** Client posts decision `approved` with a note.
- **Then:** Link `consumed`; one decision row; CR `approved`.
- **Expected:** `decision=approved`, `decided_at` set, `approved_at` set, `audit change_request.approved`; `approved_amount_minor=50000` fixed.
- **Source:** TASKPRO §6.9 (Rules + status machine); §4.6 invariant 3; §6.2.

### APR-09 — Decline consumes link and produces a decision that never counts
- **Given:** L1 active; CR `pending`.
- **When:** Client posts `declined`.
- **Then:** Link `consumed`; CR `declined`; no amount/coverage contribution.
- **Expected:** `decision=declined`; `audit change_request.declined`; `approved_extra_qty=0`, `billable_total_minor=0`.
- **Source:** TASKPRO §6.9; §4.6 invariant 4.

### APR-10 — Same decision retried is idempotent; conflicting decision is 409
- **Given:** L1 consumed by `approved`.
- **When:** The same token posts `approved` again, then `declined`.
- **Then:** Retry is a no-op success; conflict is rejected.
- **Expected:** 200 with the original decision for retry; 409 for conflicting decision; exactly one `approval_decisions` row.
- **Source:** TASKPRO §7.18; §6.9 (Rules); §6.2 (`approval_decisions` unique).

### APR-11 — Decision immutability: correction requires a new change request
- **Given:** CR approved via L1.
- **When:** Client or owner attempts to change the decision/note/amount.
- **Then:** Rejected; original history retained.
- **Expected:** 409; original decision and approved amount unchanged; new CR created for corrections.
- **Source:** TASKPRO §4.6 invariant 3; §6.9 (Rules); §6.5.

### APR-12 — Approval freezes coverage; later excess is flagged, not rejected
- **Given:** CR approved with `covers_overage_qty=300`; later usage correction leaves `base_overage_qty=0`.
- **When:** Summary and approval audit are inspected.
- **Then:** Decision stands; review flag raised.
- **Expected:** `covers_overage_qty` on CR still 300; `over_covered_qty=300`; `review_flag=true`; no 409 on the original decision.
- **Source:** TASKPRO §6.9 (Decision); §4.6 invariant 7; §6.5.

### APR-13 — No other active link survives a decision
- **Given:** (Defensive fixture) two `active` links somehow exist for one CR.
- **When:** A decision is recorded through one.
- **Then:** The other is revoked rather than left active.
- **Expected:** `active` link count for the CR is 0 after decision (consumed + revoked); audit records revoke.
- **Source:** TASKPRO §6.9 (Decision); §6.4 partial unique.

### APR-14 — Every lifecycle action writes an audit event with no tokens
- **Given:** Sequence: create → view → regenerate → revoke → expire → approve on a second CR.
- **When:** `audit_events` are read.
- **Then:** All required actions are recorded with redacted metadata.
- **Expected:** `approval_link.created`, `.viewed`, `.regenerated`, `.revoked`, `.expired`, `change_request.approved`; no raw token, token hash, or full URL in `metadata_json` or logs.
- **Source:** TASKPRO §6.9 (Audit events); §8.9.

### APR-15 — View events are rate-limited and token-free
- **Given:** Repeated public GETs with a valid token beyond the read limit.
- **When:** Requests are made.
- **Then:** 429 after the limit; view audits do not contain the token.
- **Expected:** 60/min/IP limit from §7.17; `approval_link.viewed` metadata contains no token/hash.
- **Source:** TASKPRO §6.9 (audit, rate-limited); §7.17.

### APR-16 — Change-request status machine allows only documented transitions
- **Given:** CRs in `draft`, `pending`, `approved`, `declined`, `completed`, `cancelled`.
- **When:** Each documented event and several invalid events are applied.
- **Then:** Only listed transitions succeed; terminal states are final.
- **Expected:** Create→draft; link→pending; revoke/expire→draft; approve→approved; decline→declined; delivered→completed (from approved only); cancel→cancelled (from draft/pending only). Invalid transitions return 409.
- **Source:** TASKPRO §6.9 (Change-request status machine); §6.5.

### APR-17 — Public DTO is minimal and token-scoped
- **Given:** A valid active token for a CR on W1; W1 also has other clients/CRs.
- **When:** `GET /public/approvals` resolves.
- **Then:** Only the single CR's allowed fields are returned.
- **Expected:** Only client display name, engagement name, CR title/description, quantity, unit, amount/currency, `expires_at`, link status, decision status; no workspace ID, other clients, internal notes, or token.
- **Source:** TASKPRO §7.10; §6.8.

### APR-18 — Public lookup never accepts a workspace ID
- **Given:** A request with a valid token plus a forged `workspace_id` in query/body/header.
- **When:** Public read/decision is attempted.
- **Then:** Lookup is by token hash only; the forged value is ignored or rejected.
- **Expected:** Response resolves only the token's CR; no cross-workspace data; no 200 for a token from another workspace.
- **Source:** TASKPRO §6.8; §6.5 (Tenancy and lifecycle); §7.10.

---

## 7. Module: Entitlements (`ENT-*`)

### ENT-01 — Active paid subscription with period not ended → `pro`
- **Given:** Subscription `status=active`, `current_period_end=now+10d`.
- **When:** Resolver runs.
- **Then:** Full Pro access.
- **Expected:** `pro`; `canWrite=true`, `canExport=true`.
- **Source:** TASKPRO §5.8 (order 1); §6.10 (matrix).

### ENT-02 — Canceled subscription, period not ended → `pro_until_period_end`
- **Given:** `status=canceled`, `current_period_end=now+5d`.
- **When:** Resolver runs.
- **Then:** Access continues to period end.
- **Expected:** `pro_until_period_end`; write/export allowed.
- **Source:** TASKPRO §5.8 (order 2); §6.10.

### ENT-03 — Past due within grace → `pro_grace`
- **Given:** `status=past_due`, `grace_ends_at=now+7d` (7-day grace).
- **When:** Resolver runs.
- **Then:** Grace entitlement applies.
- **Expected:** `pro_grace`; write/export allowed.
- **Source:** TASKPRO §5.8 (order 3 + grace period); §6.10.

### ENT-04 — Past due after grace → `read_only`
- **Given:** `status=past_due`, `grace_ends_at=now−1d`.
- **When:** Resolver runs.
- **Then:** Grace has expired.
- **Expected:** `read_only`; `canWrite=false`, `canExport=true`.
- **Source:** TASKPRO §5.8; §6.10 (matrix).

### ENT-05 — No paid subscription with active trial → `trial`
- **Given:** No subscription; `trial_ends_at=now+9d`.
- **When:** Resolver runs.
- **Then:** Trial entitlement.
- **Expected:** `trial`; write/export allowed.
- **Source:** TASKPRO §5.8 (order 4); §6.10.

### ENT-06 — Trial expired, no paid subscription → `read_only`
- **Given:** No subscription; `trial_ends_at=now−1d`.
- **When:** Resolver runs.
- **Then:** Workspace is read-only; data retained.
- **Expected:** `read_only`; `canWrite=false`, `canExport=true`.
- **Source:** TASKPRO §5.8 (order 5); §1.4 (trial expiry); §6.10.

### ENT-07 — On hold / expired subscription → `read_only`
- **Given:** `status=on_hold` or `expired`, no remaining grace, trial also expired.
- **When:** Resolver runs.
- **Then:** Read-only after any grace period.
- **Expected:** `read_only` for both; a still-active grace window yields `pro_grace` first.
- **Source:** TASKPRO §5.8; §6.10 (matrix).

### ENT-08 — No workspace → `onboarding`
- **Given:** User exists with no active workspace.
- **When:** Resolver runs.
- **Then:** Only workspace creation is allowed.
- **Expected:** `onboarding`; workspace creation allowed; export denied.
- **Source:** TASKPRO §6.10 (matrix, “No workspace”).

### ENT-09 — Paid subscription always outranks an active trial
- **Given:** Trial active AND subscription `active` with period not ended; also trial active + `canceled` subscription with period not ended.
- **When:** Resolver runs.
- **Then:** Paid state wins in both cases.
- **Expected:** `pro` and `pro_until_period_end` respectively, never `trial`.
- **Source:** TASKPRO §5.8 (“A paid subscription always wins over a trial”); §6.10.

### ENT-10 — Trial is user-owned, set once, and never restarts
- **Given:** U1 has `trial_started_at=null`; first workspace created at T; later workspace deleted; second workspace created at T+30d; another user has a paid subscription.
- **When:** Timeline is replayed.
- **Then:** Trial fields are set once and never changed by deletion/creation/paid state.
- **Expected:** `trial_ends_at=T+14d` exactly; values unchanged after delete/recreate; a user with a paid subscription does not consume/restart a trial.
- **Source:** TASKPRO §1.4; §5.8; §6.10 (Trial); §8.6.

### ENT-11 — Entitlement boundaries are strict `now`
- **Given:** `current_period_end=now`, `grace_ends_at=now`, `trial_ends_at=now` in separate cases.
- **When:** Resolver runs.
- **Then:** Conditions use `> now`, not `>= now`.
- **Expected:** `read_only` (or next lower state) for equality in each case; `pro` only when end is strictly in the future.
- **Source:** TASKPRO §5.8 (Entitlement resolution order).

### ENT-12 — One active workspace per user
- **Given:** U1 owns active workspace W1.
- **When:** A second active workspace is created; then W1 is soft-deleted and a new one is created.
- **Then:** Unique partial index blocks the first; allows the second after deletion.
- **Expected:** 409/conflict while W1 active; success after `deleted_at` set; exactly one owner row per workspace.
- **Source:** TASKPRO §1.3; §6.2 (`workspaces` partial unique); §6.5 (Tenancy and lifecycle).

### ENT-13 — Read-only permits viewing/export/billing/delete and blocks every write
- **Given:** `entitlement=read_only` for W1.
- **When:** Each allowed action and each blocked mutation is attempted.
- **Then:** Allowed succeed; mutations fail server-side.
- **Expected:** Allowed: sign-in, view, export, billing/portal, account deletion. Blocked with 403/`read_only`: clients, engagements, allowances, periods, usage, versions, revisions, change requests, approval links, blockers, files.
- **Source:** TASKPRO §5.8 (Read-only mode); §6.10 (Read-only permissions); §3.4 (server-side enforcement).

### ENT-14 — `/me` and `/entitlements` expose the pure resolver result
- **Given:** A subscription/trial fixture producing `pro_grace`.
- **When:** Both endpoints are called.
- **Then:** They return the same entitlement as the pure function.
- **Expected:** `entitlement="pro_grace"` in both; no client-supplied `isPro` is trusted.
- **Source:** TASKPRO §5.8 (resolver returned in `/me` and `/entitlements`); §8.6.

### ENT-15 — Deleting a workspace with a live subscription cancels or schedules cancellation
- **Given:** Workspace with `active` subscription.
- **When:** Deletion is requested.
- **Then:** User must cancel via portal or cancellation is scheduled at period end; no silent recurring charge.
- **Expected:** `cancel_at` set to period end or deletion blocked until cancellation; no recurring charge left on deleted data.
- **Source:** TASKPRO §5.8 (Workspace ownership); §6.10 (Subscription deletion).

### ENT-16 — Account deletion scrubs PII and retains only trial-integrity references
- **Given:** U1 with profile, workspace data, approvals, files, and billing references.
- **When:** Account deletion completes.
- **Then:** PII and tenant data are removed; minimal identifiers remain.
- **Expected:** Email/name/avatar, workspace rows, approvals, files deleted; `google_sub` (or keyed hash) and minimal billing refs retained solely for trial-abuse/legal; disclosed in privacy copy.
- **Source:** TASKPRO §6.10 (Account deletion and trial integrity); §8.7.

### ENT-17 — Exactly one owner member row per workspace
- **Given:** Newly created workspace W1 owned by U1.
- **When:** Members are inspected and duplicate owner insert is attempted.
- **Then:** One `owner` row exists; duplicates rejected.
- **Expected:** `workspace_members` has exactly one row with `role=owner`; duplicate insert fails.
- **Source:** TASKPRO §6.5 (Tenancy and lifecycle); §6.10 (Ownership).

---

## 8. Traceability matrix

### 8.1 Every §4.6 invariant

| §4.6 invariant | Test IDs |
|---|---|
| 1. One unit, one charge | SUM-09, SUM-10, COV-01, COV-10, COV-11, COV-12 |
| 2. Automatic overage informational | SUM-08, SUM-09, SUM-15, COV-14 |
| 3. Approved amount immutable | SUM-13, COV-13, APR-06, APR-11 |
| 4. Declined/cancelled never count | COV-07, COV-08, APR-09 |
| 5. Coverage ≤ approval; cap + flag | COV-01, COV-02, COV-11 |
| 6. Coverage period/allowance/engagement scoped | SUM-10, COV-04, COV-05, COV-06 |
| 7. Later corrections do not rewrite approvals | COV-03, APR-12 |
| 8. Latest-wins units do not sum versions | SUM-02, SUM-03, SUM-16 |
| 9. Cumulative rounds sum; audited deletion | SUM-04, SUM-05 |
| 10. Base usage separate from approved extras | SUM-11 |
| 11. Rounding once, half-up, no floats | SUM-12, SUM-14, SUM-15, FX-06 |
| 12. Currency explicit; FX snapshots | SUM-14, FX-01–FX-07 |
| 13. Closed periods frozen; audited reopen | PER-03–PER-06, COV-15 |
| 14. Carry is per allowance | PER-07–PER-11 |
| Worked example (40 h / 45 h / $500) | SUM-07, SUM-08, SUM-09 |

### 8.2 Other required areas

| Topic | Section | Test IDs |
|---|---|---|
| Measurement modes additive/latest/cumulative | §4.6, §6.5, §10.1/10.2/10.5 | SUM-01–SUM-05, SUM-16 |
| Carry capping and isolation | §4.6 (14), §10.2 | PER-07–PER-11 |
| Coverage capping & over-coverage flagging | §4.6 (5, 7), §6.5, §6.9 | COV-02, COV-03, COV-11, APR-12 |
| Closed periods | §4.6 (13), §6.5, §7.5–7.8 | PER-03–PER-06, PER-14, COV-15 |
| Approval immutability | §4.6 (3), §6.2, §6.9 | COV-13, APR-06, APR-11 |
| Money rounding and integer minor units | §3.2, §6.1, §4.6 (11) | SUM-12, SUM-14, SUM-15, FX-06 |
| Currency snapshots | §5.9, §6.7 | FX-01–FX-08, FX-12 |
| Entitlement resolution order | §5.8, §6.10 | ENT-01–ENT-11, ENT-14 |
| Link lifecycle & audit | §6.9, §8.4 | APR-01–APR-18 |
| Double-counting regression (red-first) | §4.6 (1–2), §3.3, §5.14 | SUM-09 (supporting: COV-01–COV-12) |
