# SEO / AEO / GEO audit — soloyolotools.com

Date of audit: 2026-12-12
Scope: full static Astro codebase in this repository plus the deployed site at
`https://soloyolotools.com`. Findings are recorded against the code that builds
the site; the live `robots.txt`, XML sitemap and invoice generator were fetched
and match this tree.

This is the working audit for the "Ultimate SEO + AEO + GEO Optimization"
initiative. `KEYWORD_MAP.md` holds the keyword-to-URL decisions,
`SEO_CHANGELOG.md` holds what was actually changed.

---

## 1. Site inventory

39 indexable static pages plus one `noindex` error page. All routes build to
trailing-slash URLs (`trailingSlash: 'always'`, `build.format: 'directory'`).

| Group                  | Routes                                                                                                                                                              | Count        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Home                   | `/`                                                                                                                                                                 | 1            |
| Tool hubs              | `/tools/`, `/calculators/`, `/generators/`, `/countries/`, `/resources/`                                                                                            | 5            |
| Calculators            | `/calculators/{hourly-rate, freelance-rate, project-profit, markup-vs-margin, payment-processing-fee, vat-gst-sales-tax, retainer-pricing, break-even}-calculator/` | 8            |
| Generators             | `/generators/{invoice, quote, receipt, payment-reminder}-generator/`                                                                                                | 4            |
| Country invoice guides | `us/` 1; `uk/`, `ca/`, `au/`, `de/`, `ch/`, `in/`, `ae/` 2 each                                                                                                     | 15           |
| Resources              | `/resources/e-invoicing-and-record-keeping/`                                                                                                                        | 1            |
| Legal / trust          | `/about/`, `/contact/`, `/privacy/`, `/terms/`, `/disclaimer/`                                                                                                      | 5            |
| Error                  | `/404` (noindex, no canonical)                                                                                                                                      | 1 (excluded) |

Every route is server-rendered HTML. Interactivity (calculators, generators,
command palette) is added with `client:idle`/Preact islands on top of that HTML;
no important fact is hidden behind JavaScript. This is a strong AEO/GEO baseline.

## 2. Metadata and heading architecture

- Titles are composed in `src/components/seo/SEO.astro` as
  `` `${title} | soloyolo` `` unless the title already contains the brand.
  Titles and descriptions are unique; this is enforced by
  `tests/e2e/audit.spec.ts` across `tests/e2e/routes.ts`.
- One H1 per page and no skipped heading level are enforced by the same test.
- Canonical URLs are generated in `SEO.astro` from `Astro.site` and the `path`
  prop; every indexable page has a self-referential canonical ending in `/`.
  The 404 deliberately has no canonical and carries `noindex, nofollow`.
- Open Graph and Twitter cards are emitted sitewide, with 17 custom OG images
  registered in `scripts/generate-og.mjs` for the home, hubs, calculators and
  generators. Country and legal pages use the shared `/og.jpg`.
- `robots` meta is `index, follow, max-image-preview:large, max-snippet:-1` on
  every public page.

## 3. Technical SEO

| Item                   | State                                                                                                                                            | Evidence                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Sitemap                | `@astrojs/sitemap`, filter excludes `/404`; `sitemap.xml` + index/child files; 39 URLs, real `lastmod` only where a page declares `dateModified` | `astro.config.mjs`, `dist/sitemap*.xml`, `tests/e2e/seo.spec.ts`, `scripts/lib/sitemap-lastmod.mjs` |
| robots.txt             | `Allow: /` for `*` and ~28 named search/AI crawlers; one `Sitemap:` declaration; no `Disallow`                                                   | `src/pages/robots.txt.ts`                                                                           |
| Redirects              | 31 permanent redirects for legacy paths, alternate spellings and `/404/`                                                                         | `public/_redirects`                                                                                 |
| Canonical safety       | `scripts/check-production-build.mjs` rejects canonicals that redirect, point off-site or have no built page                                      | `scripts/lib/canonical.mjs`                                                                         |
| Security headers / CSP | Generated `dist/_headers` with HSTS, nosniff, referrer policy and hash-based CSP; checked by `check-csp.mjs` and `check:production`              | `scripts/build-headers.mjs`, `config/third-party.json`                                              |
| Performance            | Recorded Lighthouse 100/100/100/100 on five routes (mobile median of 3) in the no-ad build; mobile LCP 0.91–1.21 s, CLS 0                        | `docs/phase-6-audit.md`, `docs/redesign/results.md`, `.lighthouse-run.log`                          |
| Accessibility          | axe clean on all 39 routes in both themes; keyboard and screen-reader contracts covered by Playwright                                            | `docs/content-qa.md`, `task.md`                                                                     |
| Links / orphans        | Every internal link resolves and every route has an inbound link, enforced over all `ROUTES`                                                     | `tests/e2e/audit.spec.ts`                                                                           |

## 4. Structured data

Sitewide `Organization` and `WebSite` (with `@id` entity linking) are emitted in
`BaseLayout.astro`. Per page: `WebApplication` on tool and country pages,
`CollectionPage` + `ItemList` on hubs, `BreadcrumbList` wherever breadcrumbs
render, `FAQPage` wherever `FAQList` renders, `HowTo` on the four generator
pages, `AboutPage`, `ContactPage`, `Article` on the records guide. No fake
ratings, reviews, aggregate scores or `sameAs` profiles are claimed.

## 5. Content and search-intent coverage

Strong coverage already exists for:

- **Action intent:** invoice, quote, receipt and payment-reminder generators;
  eight calculators including rate, profit, margin, fees, tax, retainer and
  break-even.
- **Problem intent:** every calculator states its formula, assumptions and a
  worked example computed by the same engine; FAQs answer adjacent questions.
- **Privacy intent:** "no account / no sign-up / no uploads / browser-only"
  appears in the generator hub, the invoice generator description and its FAQ.
- **International intent:** eight markets with genuinely localized currency,
  tax terminology, invoice conventions and dated official sources; a separate
  e-invoicing and record-keeping guide.

Search Console and Bing Webmaster data are not available in this codebase; no
query-level impressions/clicks were fabricated. Keyword opportunities below are
derived from the requested brief, the site's own documented competitor research
(`docs/home-research.md`) and on-page intent analysis.

## 6. Gaps and risks found

1. **No comparison or alternative pages exist.** All eight comparison/alternative
   targets in the brief (`SoloYolo vs Portant`, `vs Invoice-Generator.com`,
   `vs InvoiceModo`, `vs Zoho Invoice`, `vs Wave`, `vs Refrens`, best free invoice
   generators, best freelance pricing calculators) are unserved. This is the
   single largest high-intent gap.
2. **Privacy-modifier queries have no dedicated landing page.** The invoice
   generator covers "free / no account / no uploads" but its SEO title
   (`Free Invoice Generator for Freelancers`) does not target "without signup",
   "private" or "browser-based" explicitly. Creating a near-duplicate invoice
   page would cannibalize it; the correct fix is to enrich the existing page and
   add a genuinely distinct comparison/education surface where appropriate.
3. **No "how to price freelance work" guide.** The freelance-rate calculator
   serves the transactional intent; a deep guide that teaches the process and
   hands off to the calculator is a distinct informational intent, but must not
   duplicate the calculator's formula/FAQ copy.
4. **Cannibalization watch list** (no action unless overlap is confirmed):
   - `hourly-rate-calculator` vs `freelance-rate-calculator` — titles are close
     ("Hourly Rate Calculator for Freelancers" vs "Freelance Hourly Rate
     Calculator"); the pages must stay differentiated by scope (generic hourly
     wage vs sustainable freelance floor with non-billable hours and buffer).
   - Generic invoice generator vs the 15 country invoice guides — different
     intent (global document vs market-specific rules); country pages must keep
     their localized fields and sources, not restate generic invoice copy.
   - `resources/e-invoicing-and-record-keeping/` vs country guides — the former
     is a cross-market reference; country pages keep per-market detail.
5. **Advertising scripts:** `BaseLayout.astro` loads `adsbygoogle.js` in the head
   on every page under Google-managed consent (a deliberate earlier change,
   recorded in git: "auto-ads only, Google-managed consent"). The brief asks that
   ad scripts be consent-gated. Ad delivery is consent-controlled by Google's
   privacy messaging, but the script itself is not conditionally loaded. This is
   documented here and deliberately left unchanged in this SEO pass: changing
   consent behaviour risks a privacy/functional regression and needs an explicit
   owner decision.
6. **No Search Console access** in the repository, so autocomplete/related-query
   mining could not be performed from real data. No query volume figures are
   claimed anywhere in this work.

## 7. Decisions taken from this audit

- Preserve the 39 existing pages; improve rather than duplicate them.
- Add a small, high-quality `/compare/` section (one hub, six named comparisons
  and two editorial roundups) — never one page per keyword variant.
- Write comparison facts only from sources verified on 2026-12-12, show the
  checked date, link the source, and state that pricing can change.
- Give every new page unique metadata, one H1, answer-first copy, a visible FAQ
  matching its `FAQPage` markup, breadcrumbs, descriptive internal links and a
  self-referential canonical; register every new route in `tests/e2e/routes.ts`
  so the existing metadata/link/orphan gates cover it.
- Do not build income-tax estimators, thin country/freelancer pages, doorway
  pages, fake authority, fake statistics or AI-only manipulation.

---

## 8. Full page-by-page catalog findings

A second pass read every `.astro` page, layout, SEO component and data config.
The detailed catalogue is summarised here.

- **Titles and descriptions:** all 40 pre-change document titles and all 40 meta
  descriptions were unique. `about` and `contact` are the only titles without a
  ` | soloyolo` suffix because they already contain the lowercase brand; this is
  correct and the audit test accepts it.
- **Headings:** exactly one H1 on every HTML page. On the 15 country pages and
  12 tool pages the H1 comes from `ToolPageLayout` / `GeneratorPageLayout`, so a
  raw grep of the page file shows zero — the rendered page is correct.
- **Canonicals:** present and self-referential on all 39 indexable pages; only
  `/404` omits it (with `noindex, nofollow`).
- **Structured data:** `Organization` + `WebSite` sitewide; `WebApplication` on
  tool/country pages; `CollectionPage` + `ItemList` on hubs; `BreadcrumbList`
  wherever breadcrumbs render; `FAQPage` wherever `FAQList` renders; `HowTo` on
  generators; `AboutPage`, `ContactPage`, `Article` on the records guide. No
  fake reviews or ratings.
- **FAQ coverage:** 11 pre-change pages had no FAQ (all hubs, legal pages and
  404). That is deliberate: the hubs are indexes and the legal pages are not
  question-led.
- **Orphans:** none among content pages. The seven tax-invoice country variants
  are filtered from header/footer by design and reached from `/countries/`,
  `/generators/`, the invoice generator, the home country cards and the tax
  calculator. `/404` has no inbound links, as expected.
- **Repeated section scaffolding:** the eight calculator pages and fifteen
  country pages share section headings and sidebar blocks, but the formulas,
  worked examples, FAQs, sources and field behaviour are data-driven and
  distinct. This is a watch item, not a penalty: do not add a page that depends
  on the shared template alone.
- **Four exact duplicate FAQ questions existed** before this pass: payment
  terms on UK/DE/AE, currency conversion on hourly/freelance rate, margin dash
  on markup/project profit, and place of supply on the two India pages. The
  answers differed, but the repeated questions were a cannibalization signal.
  They were reworded; see `SEO_CHANGELOG.md`.

## 9. Status after implementation (2026-12-12)

Gaps 1 and 2 above are addressed: the comparison section now owns all eight
comparison/alternative intents, and the privacy modifiers are served on the
existing invoice generator page rather than a duplicate URL. Gap 3 (a standalone
"how to price freelance work" guide) remains deliberately unbuilt: the
freelance-rate calculator owns that intent and a guide is only worth adding with
a genuinely distinct angle and hand-written depth.

Post-change checks:

- 52 pages built, 51 indexable URLs in `sitemap.xml` (39 → 48 on 2026-12-12,
  then 48 → 51 with the three calculator comparisons on 2026-12-13).
- Every route: one H1, unique title/description/canonical, no skipped heading
  level, all internal links resolve, no orphans (`audit.spec.ts` + `seo.spec.ts`,
  61 checks).
- Structured data spot-checked on four comparison pages: one H1, canonical
  matching the route, `index,follow`, and FAQ JSON-LD count equal to visible
  FAQ count.
- Full desktop e2e suite: 421 passed, 5 skipped (the pre-existing consent
  harness). Network contract tests pass on all routes, so no third-party
  request or privacy regression was introduced.
- Full-site FAQ crawl: 263 unique questions, 0 exact duplicates.

The campaign is **not** complete: Search Console and Bing data were not
available in this codebase, so query-level impressions, click-through rates and
autocomplete mining remain with the site owner. See the follow-up list in
`SEO_CHANGELOG.md`.
