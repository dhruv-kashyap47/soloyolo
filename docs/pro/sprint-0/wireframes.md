# SoloYolo Pro — Sprint 0 low-fidelity wireframes

Status: Sprint 0 draft. These are **low-fidelity** sketches — structure, controls and data only, not visual design. Reuse existing tokens/components (TASKPRO §9.4, §11.1). Routes are hash-based under `/app/#/...` (TASKPRO §5.3, §9.1).

## Global annotation key and hard rules

Legend: `[ ]` button or input · `▾` select · `▸` current/active item · `✓` completed state · `…` truncated text · `( )` annotation, not UI.

Applies to **every** `/app/#/*` and `/approve/#<token>` screen (TASKPRO §2.4, §5.3, §8.4, §8.8, §9.2, §9.7, §9.8, §11.5):

- **No ads, no GTM, no consent banner, no marketing header/footer.** Free-page ads/analytics stay consent-gated and unchanged; app/approval pages are `noindex` + `X-Robots-Tag: noindex`, out of the sitemap.
- App data calls only to `api.soloyolotools.com`; server-side product events only, **no PII** (no client names, notes, amounts, file names, document contents) to analytics.
- One `h1` per screen; labels on every input; keyboard + focus traps; no color-only status; WCAG 2.2 AA / axe-clean (§9.6).
- Read-only entitlement (trial/subscription expired) disables all create/edit actions but keeps view, export, billing, delete (§5.8).
- Money shown with explicit ISO currency; FX snapshot shown where converted; attribution "Exchange rates: Frankfurter (frankfurter.dev)" in reports/CSV and data-source note (§5.9).

---

## 1. Shared navigation — app shell (desktop)

TASKPRO §9.2, §9.5.

```
+--------------------------------------------------------------------------+
| SoloYolo | Workspace: Acme Studio ▾ | Trial: 9 days left | [New +] | [◉]  |
+-----------+--------------------------------------------------------------+
| NAV       |  <content area — one h1 per screen>                          |
| ▸ Dash    |                                                              |
|   Clients |                                                              |
|   Engage..|                                                              |
|   Billing |                                                              |
|   Settings|                                                              |
+-----------+--------------------------------------------------------------+
```

- Top bar: workspace name, user menu (`◉`), global **New** action (client / engagement / change request).
- Left nav (desktop): Dashboard, Clients, Engagements, Billing, Settings. No marketing chrome, no consent banner, no ads, no GTM.

### Shared navigation — mobile (bottom bar)

```
+------------------------------------+
| SoloYolo | Acme ▾ | [New +] | [◉]  |
+------------------------------------+
| <content — tables become cards>    |
+------------------------------------+
| Dash | Clients | + | Bill | Set   |
+------------------------------------+
```

- Bottom nav: Dashboard, Clients, New, Billing, Settings. Large tap targets, no hover-only actions; test 320/375/390/768 px (§9.5).

---

## 2. Dashboard — `/app/#/`

TASKPRO §9.3 (Dashboard), §1.5, §3.4.

```
+--------------------------------------------------------------------------+
| Dashboard                              [Add usage]  [New change request] |
+--------------------------------------------------------------------------+
| [Trial — 9 days left]   entitle: trial   [Upgrade]   (or PRO / READ ONLY) |
+--------------------------------------------------------------------------+
| ACTIVE ENGAGEMENTS                                                        |
| +-----------------------------+-----------+----------------------------+  |
| | Acme / Retainer (Sep)       | 45 / 40 h | ████████░ 112%  [Open]     |  |
| | Blog copy / Fixed scope     | 8k / 10k w| ██████░░  80%   [Open]     |  |
| +-----------------------------+-----------+----------------------------+  |
| PENDING APPROVALS (2)                                                     |
| • "Extra homepage round" — Acme — sent 2d ago            [View]          |
| • "Round 3" — Blog copy — sent 5d ago                    [View]          |
| BLOCKERS (1)                                                              |
| • "Need brand assets" — Acme — revised due 12 Sep        [View]          |
+--------------------------------------------------------------------------+
| EMPTY STATE (new workspace): "Add your first client"      [Add client]    |
+--------------------------------------------------------------------------+
```

- **Controls:** Add usage, New change request, Upgrade, per-row Open/View, empty-state Add client.
- **Data shown:** trial/paid status + entitlement badge; active engagements with used/included and utilization; pending approvals with age; current blockers with revised due date.
- Utilization >100% is an **estimate only**; it is not billable until an approved change request (§4.6).

---

## 3. Engagement ledger — `/app/#/engagements/:id`

TASKPRO §9.3 (Engagement ledger), §4.2, §4.6.

```
+--------------------------------------------------------------------------+
| Acme — Monthly retainer  [Active]  USD  [Period: Sep 2026 ▾]  [Edit terms]|
+--------------------------------------------------------------------------+
| SUMMARY  Included 40h | Carry 2h | Used 45h | Remaining 0 | Overage 5h*   |
|          Approved extras $500 | BILLABLE $500   [Export CSV] [Print]     |
+--------------------------------------------------------------------------+
| ALLOWANCE: Included hours (minutes · additive)      [Edit allowance]     |
|  Included 2400m | Carry 120m | Used 2700m | Unbilled overage 180m*        |
|  [Log usage]   date | qty | note | source  (filtered by allowance)       |
| ALLOWANCE: Requests (requests · additive)      [Edit allowance]          |
| ALLOWANCE: Website copy (words · latest)  → [Version timeline →]         |
| ALLOWANCE: Revision rounds (rounds · cumulative) → [R1 R2 R3] [+ Round]   |
+--------------------------------------------------------------------------+
| CHANGE REQUESTS   title | status | approved amt | coverage  [New CR]      |
|   "Extra homepage round" | pending | —          | 180m                    |
| BLOCKERS  "Need brand assets" — revised due 12 Sep            [+ Blocker]|
+--------------------------------------------------------------------------+
```

- **Controls:** period selector (retainer) or project total; Edit terms; per-allowance Edit; Log usage; Version timeline link; round list/add; New CR; + Blocker; Export CSV; Print.
- **Data shown:** header client/template/currency/status; one card per allowance line with included, carry, base used, remaining, unbilled overage, approved extras; usage table; version timeline entry point; revision rounds; change-request table (status, approved amount, overage coverage); blockers with revised due date; summary.
- `*` = informational estimate; never added to billable total (§4.6). Carry is per allowance line only; hours never carry into requests (§4.6 invariant 14).

---

## 4. Allowance editor — `/app/#/engagements/:id/settings`

TASKPRO §6.2 (`engagement_allowances`), §9.3, §4.3. Panel/modal from engagement terms.

```
+----------------------------------------------------------------------------------+
| Edit allowances — Acme retainer                              [+ Add line]         |
+----------------------------------------------------------------------------------+
| # | Label           | Unit      | Mode       | Included | Basis | Rate  | Rollover|
| 1 | Included hours  | minutes ▾ | additive ▾ | 2400     | 60    | 1000  | on / 25h|
| 2 | Requests        | requests ▾| additive ▾ | 10       | 1     | 5000  | off     |
| 3 | Revision rounds | rounds ▾  | cumulative | 2        | 1     | 6000  | off     |
|                                          [Remove line]              [Save]       |
+----------------------------------------------------------------------------------+
| Per line: label · unit · measurement_mode · included_qty · rate_basis_qty ·       |
| overage_rate_minor · rollover_enabled + cap · sort_order.  [Cancel]               |
+----------------------------------------------------------------------------------+
```

- **Controls:** Add/Remove line, per-line selects for unit and measurement mode, numeric fields, rollover toggle + cap, Save, Cancel.
- **Data shown:** label, unit, mode, included qty, rate basis, overage rate, rollover settings.
- **Rules to annotate in UI:** allowed mappings only — minutes/requests→`additive`, words/slides→`latest`, rounds→`cumulative` (§6.2); unique label per engagement; rollover for retainers only; overage rate is an **estimate**, not auto-billed (§4.6). Disabled in read-only mode.

---

## 5. Version timeline — panel within engagement (latest-wins allowance)

TASKPRO §6.2 (`engagement_versions`), §4.6 invariant 8, §9.3.

```
+--------------------------------------------------------------------------+
| Version timeline — "Website copy" (words · latest)     [+ New version]    |
+--------------------------------------------------------------------------+
| v3  "Draft 3"   9,800 words   LATEST ✓  2026-09-10  hash 9f3a…  [note]    |
|     source: draft-v3.docx   count: intl-segmenter-v1                     |
| v2  "Draft 2"   9,200 words   history   2026-09-08  hash 4c1b…            |
| v1  "Draft 1"   7,500 words   history   2026-09-05  hash 77de…            |
+--------------------------------------------------------------------------+
| Delivered count = latest version only (9,800). Older versions = history, |
| NOT extra usage. Versions immutable; corrections create a new version.   |
+--------------------------------------------------------------------------+
```

- **Controls:** New version (new snapshot; manual override requires a reason in note). No manuscript/deck upload by default.
- **Data shown:** version_no, label, quantity + unit, count_method, content_hash, note, source_filename, occurred_on; LATEST marker.
- Latest-wins only: never sum versions (§4.6 invariant 8).

---

## 6. Change request — in-app detail

TASKPRO §9.3 (Change request), §6.2 (`change_requests`, `approval_links`), §4.6, §8.4.

```
+--------------------------------------------------------------------------+
| Change request — "Extra homepage round"          [Pending]               |
+--------------------------------------------------------------------------+
| Allowance: Included hours ▾   Title [Extra homepage round            ]   |
| Description [Another round after final sign-off...                  ]   |
| Qty [180] minutes   Rate [$100 / 60 min]   Requested amount [$300.00]   |
| Covers overage [180] min  (prefilled from unbilled overage 180m)          |
| Currency: USD   [+ Add attachment] (PDF/PNG/JPEG/WebP, ≤5)               |
+--------------------------------------------------------------------------+
| [Save draft] [Create approval link] [Copy link] [Regenerate] [Revoke]    |
+--------------------------------------------------------------------------+
| STATUS:  draft ✓ → pending ✓ → approved / declined                       |
| LINK HISTORY: created 2d ago · viewed 1d ago · active (expires 30d)       |
| DECISIONS (immutable): —                                                  |
+--------------------------------------------------------------------------+
| Note: automatic overage is an estimate; only an approved change request   |
| is billable. Approved qty/amount are fixed forever.                       |
+--------------------------------------------------------------------------+
```

- **Controls:** allowance select, title/description/qty/rate inputs, covers-overage picker, Save draft, Create/Regenerate link, Copy link, Revoke, Add attachment.
- **Data shown:** requested amount computed `ceil(qty / rate_basis) × rate`; status timeline; link lifecycle (created/viewed/revoked/expired/consumed); immutable decision history; attachments; currency + FX snapshot.
- **No double count:** one unit one charge; approved amount immutable; declined/cancelled never count; at most one active link; regeneration revokes old link first; expiry returns CR to draft (§4.6, §8.4). Disabled in read-only mode.

---

## 7. Approval page — `/approve/#<token>` (desktop)

TASKPRO §9.3 (Approval page), §8.4, §5.3.

```
+------------------------------------------------------+
| SoloYolo          (no login · no ads · no GTM)        |
+------------------------------------------------------+
| Approval requested by Acme Studio                    |
| Engagement: Monthly retainer                        |
+------------------------------------------------------+
| Extra homepage round                                |
| Another round after final sign-off.                 |
+------------------------------------------------------+
| Allowance: Included hours                           |
| Quantity: 180 minutes                               |
| Amount: $300.00 USD                                 |
+------------------------------------------------------+
| [ Approve ]          [ Decline ]                    |
| Note (optional) [__________________________]        |
+------------------------------------------------------+
| Status: Active · This link expires 28 Sep 2026      |
+------------------------------------------------------+
```

- **Controls:** Approve / Decline, optional note. **Data shown only:** client/engagement name, request title/description, allowance label, quantity, unit, amount, currency, expiry, link status. No login, no other data.
- Token lives in the URL **fragment**, never in query string; sent to API via Authorization header; never in logs/analytics/Referer (§8.4). Immutable decision; revoked/expired links return 410 with no data. `noindex`, no ads, no GTM.

### Client-facing approval screen on a phone (highest-priority mobile screen)

TASKPRO §9.5, §9.6, §8.4.

```
+----------------------------+
| SoloYolo                   |
+----------------------------+
| Acme Studio requests       |
| approval                   |
| Monthly retainer           |
+----------------------------+
| Extra homepage round       |
| Another round after final  |
| sign-off.                  |
+----------------------------+
| Included hours             |
| 180 minutes                |
| $300.00 USD                |
+----------------------------+
| [    Approve    ]          |
| [    Decline    ]          |
| Note (optional) [_______]  |
+----------------------------+
| Expires 28 Sep · Active    |
+----------------------------+
```

- Large tap targets; tables become cards; test 320/375/390 px; screen-reader test of the approval flow (§9.5, §9.6). Single `h1`, labeled note, announced errors, no color-only status.
- Same hard rule: **no ads, no GTM, no consent banner, noindex**; token in fragment only.

---

## 8. Billing — `/app/#/billing`

TASKPRO §9.3 (Billing), §1.4, §5.8, §8.8.

```
+--------------------------------------------------------------------------+
| Billing                                                                   |
+--------------------------------------------------------------------------+
| [Trial — 9 days left]   Entitlement: trial   (user-level, never resets)   |
+--------------------------------------------------------------------------+
| Current plan: Free trial     Status: Active                               |
| [ Upgrade Monthly $9 ]   [ Upgrade Annual $90 — 2 months free ]           |
+--------------------------------------------------------------------------+
| Entitlement states: pro | pro_grace | pro_until_period_end | trial |       |
| read_only             (paid subscription always wins over trial)          |
+--------------------------------------------------------------------------+
| [ Manage / cancel subscription ] → Dodo customer portal (hosted)          |
+--------------------------------------------------------------------------+
| ! After trial: workspace READ-ONLY — data retained; checkout reactivates. |
| ! Deleting a workspace with a live subscription cancels at period end.    |
+--------------------------------------------------------------------------+
```

- **Controls:** Upgrade monthly/annual (top-level navigation to Dodo hosted checkout — no card fields on our origin), Manage/cancel via Dodo portal, links to settings/export/delete.
- **Data shown:** user-level trial days remaining, current plan/status, entitlement state, plan prices, warnings.
- **Disclosures to surface:** Dodo is merchant of record (VAT/GST/sales tax); 14-day no-card trial, one per user, never reset; auto-renew until cancelled; 7-day grace on failed payment; no refund promised outside Dodo policy (§1.4, §5.8, §8.6). Paid entitlement always outranks trial; never trust client-side `isPro` (§5.8).
