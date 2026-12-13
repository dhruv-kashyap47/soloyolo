# SEO / AEO / GEO change log

Date of first pass: 2026-12-12. Follow-up bug-fix and calculator-comparison
expansion: 2026-12-13.
Audience: the person maintaining `soloyolotools.com`. Each entry records what
changed, why, and how it was verified.

## 2026-12-13 — Calculator-to-document comparisons (3 new pages)

**Why:** the brief asked for a comparison with Upwork, SalaryBox and Bonsai
Calculators around one idea: a standalone rate calculator stops at the rate,
while soloyolo keeps the pricing maths and the client-ready PDF generators on
one free, accountless site. Research was done from official pages on 2026-12-13
and every claim is sourced on the page with the check date.

| URL                                        | Intent                           | Verified angle                                                                                                                                                                                                                                      |
| ------------------------------------------ | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/compare/soloyolo-vs-upwork/`             | `soloyolo vs Upwork`             | Upwork free Freelance Rate Calculator bakes in 60% billable hours and a 25% tax set-aside; hourly invoices come from Work Diary on a contract; service fees 0–15%, Direct Contracts 5%. No documented calculator-to-invoice export.                 |
| `/compare/soloyolo-vs-salarybox/`          | `soloyolo vs SalaryBox`          | Free calculator with an Indian market benchmark, no signup; free Word/Excel invoice templates; payroll app is a separate paid product. No documented calculator-to-template handoff.                                                                |
| `/compare/soloyolo-vs-bonsai-calculators/` | `soloyolo vs Bonsai Calculators` | Free Rates Explorer benchmarks peer rates and Billable Hours Calculator starts from a chosen rate; no free calculator derives a rate from income and non-billable time. Paid suite documents rate → time entry → invoice, not calculator → invoice. |

All three pages use the shared comparison layout: answer-first verdict,
competitor-specific fact table, three unique difference sections, two balanced
"choose this if" lists, a transparency section listing what could not be
verified, unique FAQs and a source list. No invented weaknesses, no universal
"best" claim, no paid placements. Where a handoff could not be verified, the
page says that explicitly rather than asserting one exists or cannot exist.

**Existing tool-page improvements (priority 1):** the freelance-rate and
hourly-rate calculator pages each gained a distinct section that carries the
calculated rate into a quote and invoice, worked with the same engine and
figures as the page's examples; the freelance-rate page also covers the receipt.
No new generic guide or landing page was
created: the "One workflow, five tools" strip and the calculator FAQs already
cover the same intent, so a separate page would cannibalize them.

**Gates:** three routes added to `tests/e2e/routes.ts`; comparison count in the
unit test raised from 6 to 9; hub index updated. Verification: `pnpm verify`
and the full SEO/audit e2e gate.

## 2026-12-13 — Follow-up review fixes

An independent review after the first commit found seven issues; these were
fixed in a second commit:

1. **Missing sources in the pricing roundup.** The prose named Bonsai's
   billable-hours calculator and Harvest's hourly-rate benchmark, but neither
   was in the source list. Both official URLs were added, so every factual claim
   now has a linked source.
2. **Missing test gate.** The changelog claimed a dropped roundup link would
   fail a test, but no such assertion existed. Added a unit test that every
   `ROUNDUP_LABELS` key is linked from at least one named comparison, and added
   the pricing roundup to two comparisons' `related` lists. The changelog now
   describes the data-level and rendered checks accurately.
3. **Grammar:** `an hosted` → `a hosted` in the Zoho comparison.
4. **Possessives:** `SoloYolo's`, `Portant's`, `the tool's`, `each product's`
   and `each provider's` in the comparison and hub copy.
5. **Duplicate closing heading:** the comparison layout rendered the button
   label as both the closing `<h2>` and the CTA. Added a separate `closingTitle`
   prop; the label now appears once.
6. **Changelog precision:** "two or three sibling comparisons" → "two or three
   related comparison or tool pages", since the pricing roundup links to tools.
7. The two pre-existing empty component files were retained deliberately at the
   site owner's instruction.

Verification after the fixes: `pnpm verify` (716 unit tests, 0 typecheck
errors), 58 SEO/audit e2e checks, and a rendered check confirming the closing
label appears once.

## 2026-12-12 — Comparison section shipped (9 new pages)

**Why:** `SEO_AUDIT.md` gap 1 found that every comparison/alternative query in
the brief was unserved. `KEYWORD_MAP.md` section D now assigns each intent one
URL. No existing page was duplicated.

### Added pages

| URL                                            | Intent                                       | Distinct value                                                                                                          |
| ---------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `/compare/`                                    | Comparison index + methodology               | Index and how-we-check rules only; no ranking, no repeated verdict table.                                               |
| `/compare/soloyolo-vs-portant/`                | `SoloYolo vs Portant`                        | Free browser generator vs a paid HubSpot-centred automation product; own facts, FAQ and verdict.                        |
| `/compare/soloyolo-vs-invoice-generator-com/`  | `SoloYolo vs Invoice-Generator.com`          | Template catalogue, sending and API vs a connected document chain; own facts, FAQ and verdict.                          |
| `/compare/soloyolo-vs-invoicemodo/`            | `SoloYolo vs InvoiceModo`                    | India GST fields vs eight configured markets; local history caps and Pro availability; own facts, FAQ and verdict.      |
| `/compare/soloyolo-vs-zoho-invoice/`           | `SoloYolo vs Zoho Invoice`                   | No-account browser tool vs a free-for-life hosted app with firm free-tier limits; own facts, FAQ and verdict.           |
| `/compare/soloyolo-vs-wave/`                   | `SoloYolo vs Wave`                           | Document vs bookkeeping ledger; payment fees, Pro features and the 2026 legacy-plan change; own facts, FAQ and verdict. |
| `/compare/soloyolo-vs-refrens/`                | `SoloYolo vs Refrens`                        | No-account tool vs a cloud sales workspace; conflicting free allowance disclosed; own facts, FAQ and verdict.           |
| `/compare/best-free-invoice-generators/`       | `best free invoice generators`, alternatives | Editorial criteria and "best for" framing for seven tools, not a copy of the hub.                                       |
| `/compare/best-freelance-pricing-calculators/` | `best freelance pricing calculators`         | Separates income-goal, billable-hours and market-benchmark tools; names only verified tools.                            |

Nine new indexable URLs in total (39 → 48), all registered in
`tests/e2e/routes.ts`.

### Factual discipline

- Every competitor claim came from an official page read on 2026-12-12. Each
  comparison links those sources and prints the check date.
- Conflicts and unknowns are printed in a visible "What we could not verify"
  section: Portant monthly prices, Invoice-Generator.com rendering location and
  paid API price, InvoiceModo Pro availability and logo-upload conflict, Zoho
  standalone-generator account rule, Wave PDF/plan ambiguity, and Refrens
  conflicting free-document allowance.
- No invented weaknesses, no fake ratings, no "best overall" claims and no paid
  placements. Each page has two balanced "choose this if" lists.

### Implementation

- `src/data/comparisons.ts` — typed, validated comparison data and roundups.
- `src/components/comparisons/ComparisonTable.astro` — semantic table with
  `caption` and `scope`, horizontally scrollable on small screens.
- `src/components/layout/ComparisonPageLayout.astro` — shared page shell with
  answer-first header, check date, source list, transparency notes and FAQ.
- `src/pages/compare/[slug].astro` — six one-to-one pages from static paths.
- `src/pages/compare/index.astro`, `src/pages/compare/best-*/index.astro` — hub
  and two roundups.
- Each comparison emits `Article` (`about` the two `SoftwareApplication`
  entities), `BreadcrumbList` and `FAQPage` alongside the sitewide `Organization`
  and `WebSite`. The hub emits `CollectionPage` + `ItemList`.
- `tests/e2e/routes.ts` registers all nine routes so the existing metadata,
  heading, canonical, link and orphan gates cover them.
- `tests/unit/comparisons.test.ts` enforces unique slugs/titles/descriptions,
  non-repeating FAQ questions, source links, a machine-readable check date, the
  roundup counts, and that every roundup is linked from at least one named
  comparison. The rendered check date, heading outline, canonical, FAQ parity
  and link resolution are covered by `tests/e2e/audit.spec.ts` and
  `tests/e2e/seo.spec.ts` over `tests/e2e/routes.ts`.

### Internal linking

- Footer: "Compare tools", "Invoice generator alternatives" and "Pricing
  calculators compared" under Site.
- `/generators/`: a "How these tools compare" section linking the hub and four
  comparison pages.
- `/calculators/`: a "Not all rate calculators calculate a rate" section linking
  the pricing roundup.
- `/generators/invoice-generator/`: contextual links to the invoice-generator
  roundup and the Portant comparison.
- Every new page links back to the hub, to at least one relevant tool, and to
  two or three related comparison or tool pages. No route is an orphan.

## 2026-12-12 — Privacy-modifier coverage on the existing invoice page

**Why:** `invoice generator without signup`, `private invoice generator` and
`browser-based invoice generator` are the same document-creation intent with a
privacy modifier. A new URL would cannibalize the owner, so the existing page
was enriched: `src/pages/generators/invoice-generator/index.astro` now has a
"private, browser-based invoice generator" section with an answer-first
paragraph, local-storage disclosure and a link to the privacy policy. No new
tool page was created.

## 2026-12-12 — Duplicate FAQ questions removed

**Why:** the full-site FAQ crawl found four exact question strings repeated on
unrelated or loosely related pages. The answers were genuinely different, but
the duplicate questions are a cannibalization signal. Reworded in place:

| Question before                                | Pages                            | After                                                                    |
| ---------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------ |
| What payment terms are normal?                 | UK, DE, AE invoice pages         | "…in the UK?", "…in Germany?", "…in the UAE?"                            |
| Does the currency selector convert my numbers? | hourly rate, freelance rate      | freelance rate: "Does the freelance rate calculator convert currencies?" |
| Why is margin or markup shown as a dash?       | markup vs margin, project profit | project profit: "Why does project profit show a dash for margin?"        |
| What is the place of supply?                   | India invoice, India GST         | GST page: "What does place of supply mean on a GST invoice?"             |

Answers were unchanged. Result: **0 exact duplicate FAQ questions** across all
48 indexable HTML pages (verified against `dist/`).

## Deliberately not changed

- **AdSense loading.** `BaseLayout.astro` still loads the AdSense tag sitewide
  under Google-managed consent. The brief asks for scripts to be loaded only
  with advertising consent, but this is an existing, tested product decision
  (`analytics-consent.spec.ts` asserts it). Changing it is a privacy/functional
  change with its own owner, not an SEO change. Logged in `SEO_AUDIT.md` gap 5.
- **No new country or freelancer pages**, no income-tax estimators, no search
  page, no mass programmatic content. See `KEYWORD_MAP.md` section F.
- **No competitor pages were written from unverified claims.** Where research
  was uncertain, the page says so.

## Verification

| Gate                                                                                        | Result                                                                                              |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `pnpm typecheck`                                                                            | 0 errors, 0 warnings                                                                                |
| `pnpm lint`                                                                                 | clean                                                                                               |
| `pnpm test`                                                                                 | 715 tests pass (52 files)                                                                           |
| `pnpm build`                                                                                | 49 pages built; 48 URLs in `sitemap.xml`; 25 with a real `lastmod`                                  |
| `check:no-beacon` / headers / sitemap postbuild                                             | clean; 0 SDK or beacon references                                                                   |
| `pnpm test:e2e -- --project=desktop-chromium tests/e2e/audit.spec.ts tests/e2e/seo.spec.ts` | 58 pass                                                                                             |
| Full `pnpm test:e2e -- --project=desktop-chromium`                                          | 421 pass, 5 skipped (consent harness)                                                               |
| Per-page HTML check on 4 comparison pages                                                   | one H1, canonical matches route, `index,follow`, FAQ JSON-LD count equals visible `<details>` count |
| Full-site FAQ crawl (`dist/`)                                                               | 263 unique questions, 0 exact duplicates                                                            |
| Live `robots.txt`, `sitemap.xml` and invoice generator fetched before work                  | matched this tree                                                                                   |

No calculator, generator, currency, tax rule, privacy behaviour or ad-consent
code was modified. No performance regression was introduced: the new pages are
static HTML with no client islands, and the network contract tests pass on all
49 routes.

## Follow-up for the site owner

- Submit the updated sitemap in Search Console; the 9 new `/compare/` URLs will
  appear there automatically.
- Review the comparison pages after any provider pricing change, and bump the
  visible check date when you re-verify.
- Re-check the two roundups once Search Console shows which comparison queries
  actually get impressions; consolidate if two pages start competing.
