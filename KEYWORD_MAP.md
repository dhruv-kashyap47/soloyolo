# Keyword → URL map — soloyolotools.com

Date: 2026-12-12. This is the single source of truth for which URL owns which
search intent. Before writing or changing any page, find the intent here. If a
cluster already has an owner, improve that page instead of creating another.

Rules (from the brief, applied strictly):

1. Same intent → improve or consolidate the existing URL.
2. Different intent → new page only with meaningful differentiation.
3. Similar topic, different audience → separate pages only when each has unique
   value.
4. Never create multiple URLs for keyword variants of the same query.
5. One authoritative page per intent wherever practical.

Legend: **OWNER** = the one URL that should rank; **SUPPORT** = a page that may
rank for secondary variants but must not compete with the owner's H1/title;
**NEW** = approved in this initiative; **NONE** = deliberately not built.

---

## A. Action keywords (transactional)

| Primary / variant queries                                                                                                                 | Owner                                     | Status  | Notes                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| free invoice generator; invoice generator; create invoice PDF; free PDF invoice maker                                                     | `/generators/invoice-generator/`          | OWNER   | Already the strongest page. Title/description to be sharpened for "free"/"PDF"/"no signup" variants without creating a second invoice page. |
| invoice generator without signup; free invoice generator without registration; private invoice generator; browser-based invoice generator | `/generators/invoice-generator/`          | OWNER   | Same document-creation intent with a privacy modifier. Served on the existing page via answer-first copy + FAQ, not a duplicate route.      |
| generate quote; free quote generator; quote maker                                                                                         | `/generators/quote-generator/`            | OWNER   | Distinct document type.                                                                                                                     |
| create receipt; receipt generator; payment receipt maker                                                                                  | `/generators/receipt-generator/`          | OWNER   | Distinct document type.                                                                                                                     |
| payment reminder generator; invoice follow-up letter generator                                                                            | `/generators/payment-reminder-generator/` | OWNER   | Distinct document type.                                                                                                                     |
| all document generators; invoice quote receipt tools                                                                                      | `/generators/`                            | SUPPORT | Hub, not a competitor to the four tool pages.                                                                                               |

## B. Problem keywords (informational + tool hybrid)

| Primary / variant queries                                                 | Owner                                             | Status               | Notes                                                                                                                                                                      |
| ------------------------------------------------------------------------- | ------------------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| calculate freelance rate; freelance hourly rate calculator                | `/calculators/freelance-rate-calculator/`         | OWNER                | Sustainable rate: non-billable hours, overhead and buffer.                                                                                                                 |
| calculate hourly rates; hourly rate calculator                            | `/calculators/hourly-rate-calculator/`            | OWNER                | Generic wage-to-rate conversion. Must stay narrower than the freelance rate page to avoid cannibalization.                                                                 |
| account for non-billable hours                                            | `/calculators/freelance-rate-calculator/`         | SUPPORT              | Covered by its formula/assumptions, not a separate page.                                                                                                                   |
| calculate project profit; freelance project profit calculator             | `/calculators/project-profit-calculator/`         | OWNER                |                                                                                                                                                                            |
| calculate profit margins; markup vs margin; profit margin calculator      | `/calculators/markup-vs-margin-calculator/`       | OWNER                |                                                                                                                                                                            |
| calculate payment fees; payment processing fee calculator                 | `/calculators/payment-processing-fee-calculator/` | OWNER                |                                                                                                                                                                            |
| calculate retainer pricing; freelance retainer calculator                 | `/calculators/retainer-pricing-calculator/`       | OWNER                |                                                                                                                                                                            |
| break-even calculator for freelancers                                     | `/calculators/break-even-calculator/`             | OWNER                |                                                                                                                                                                            |
| calculate GST/VAT; VAT GST sales tax calculator                           | `/calculators/vat-gst-sales-tax-calculator/`      | OWNER                | Indirect tax only; deliberately no income-tax keywords.                                                                                                                    |
| how to price freelance work; how to set your freelance rate               | `/calculators/freelance-rate-calculator/`         | OWNER                | Formula, assumptions and FAQ. A 2026-12-13 section carries the rate into quote/invoice/receipt on the same page, answering the handoff question without a duplicate guide. |
| freelance pricing calculators compared; best freelance pricing calculator | `/compare/best-freelance-pricing-calculators/`    | NEW ONLY IF VERIFIED | Editorial "how to choose" page; no invented competitor features.                                                                                                           |

## C. Privacy keywords

| Primary / variant queries                                                               | Owner                            | Status  | Notes                                      |
| --------------------------------------------------------------------------------------- | -------------------------------- | ------- | ------------------------------------------ |
| private invoice generator; browser-based invoice generator; no signup invoice generator | `/generators/invoice-generator/` | OWNER   | See cluster A.                             |
| privacy-first business tools; no account freelance tools                                | `/tools/` + `/privacy/`          | SUPPORT | Hub and policy, not a competing tool page. |

## D. Comparison keywords

The six original comparison URLs were **shipped on 2026-12-12**; the Upwork,
SalaryBox and Bonsai Calculators comparisons were added on **2026-12-13**. See
`SEO_CHANGELOG.md` for the URLs, verification and gates.

| Primary / variant queries                                    | Owner                                          | Status  | Notes                                                              |
| ------------------------------------------------------------ | ---------------------------------------------- | ------- | ------------------------------------------------------------------ |
| SoloYolo vs Portant; Portant alternative                     | `/compare/soloyolo-vs-portant/`                | NEW     | Distinct named entity; unique facts and verdict.                   |
| SoloYolo vs Invoice-Generator.com                            | `/compare/soloyolo-vs-invoice-generator-com/`  | NEW     | Distinct entity (template library / API).                          |
| SoloYolo vs InvoiceModo                                      | `/compare/soloyolo-vs-invoicemodo/`            | NEW     | Distinct entity (India GST focus).                                 |
| SoloYolo vs Zoho Invoice; Zoho Invoice alternative           | `/compare/soloyolo-vs-zoho-invoice/`           | NEW     | Distinct entity (cloud accounting).                                |
| SoloYolo vs Wave; Wave invoicing alternative                 | `/compare/soloyolo-vs-wave/`                   | NEW     | Distinct entity (bookkeeping + payments).                          |
| SoloYolo vs Refrens; Refrens alternative                     | `/compare/soloyolo-vs-refrens/`                | NEW     | Distinct entity (cloud CRM-style invoicing).                       |
| best free invoice generators; invoice generator alternatives | `/compare/best-free-invoice-generators/`       | NEW     | Editorial roundup with stated criteria; not a copy of the hub.     |
| best freelance pricing calculator alternatives               | `/compare/best-freelance-pricing-calculators/` | SHIPPED | Criteria-led; named tools only where facts are verified.           |
| soloyolo vs Upwork; Upwork freelance rate calculator         | `/compare/soloyolo-vs-upwork/`                 | SHIPPED | Marketplace calculator and contract-driven invoices; check date.   |
| soloyolo vs SalaryBox; SalaryBox freelance rate calculator   | `/compare/soloyolo-vs-salarybox/`              | SHIPPED | India benchmark and payroll tools; invoice templates, check date.  |
| soloyolo vs Bonsai Calculators; Bonsai rate calculator       | `/compare/soloyolo-vs-bonsai-calculators/`     | SHIPPED | Market benchmarks and free tools vs a paid client suite.           |
| compare invoice tools; all SoloYolo comparisons              | `/compare/`                                    | SUPPORT | Index + methodology only, no ranking, no duplicate verdict tables. |

**Anti-cannibalization controls for cluster D:** every comparison page has its own
H1, unique title/description, unique answer-first verdict, a competitor-specific
fact table, unique "who it fits" prose, its own FAQ set and its own source list.
The hub never repeats a full side-by-side table. The roundup uses a different
frame (editorial criteria and "best for" picks) from the one-to-one pages.

## E. International keywords

| Primary / variant queries                                | Owner                                                      | Status              | Notes                                                  |
| -------------------------------------------------------- | ---------------------------------------------------------- | ------------------- | ------------------------------------------------------ |
| US invoice generator; US sales tax invoice               | `/us/invoice-generator/`                                   | OWNER               | Localized currency, terms, fields, sources.            |
| UK invoice generator; VAT invoice generator UK           | `/uk/invoice-generator/`, `/uk/vat-invoice-generator/`     | OWNER (two intents) | Standard vs full VAT invoice.                          |
| Canada invoice generator; GST/HST invoice generator      | `/ca/invoice-generator/`, `/ca/gst-hst-invoice-generator/` | OWNER (two intents) |                                                        |
| Australia invoice generator; tax invoice Australia       | `/au/invoice-generator/`, `/au/tax-invoice-generator/`     | OWNER (two intents) |                                                        |
| Germany invoice generator; Rechnung; VAT invoice Germany | `/de/invoice-generator/`, `/de/vat-invoice-generator/`     | OWNER (two intents) |                                                        |
| Switzerland invoice generator; MWST invoice              | `/ch/invoice-generator/`, `/ch/vat-invoice-generator/`     | OWNER (two intents) |                                                        |
| India GST invoice generator                              | `/in/invoice-generator/`, `/in/gst-invoice-generator/`     | OWNER (two intents) |                                                        |
| UAE VAT invoice generator; TRN invoice                   | `/ae/invoice-generator/`, `/ae/vat-invoice-generator/`     | OWNER (two intents) |                                                        |
| invoice requirements by country                          | `/countries/`                                              | SUPPORT             | Hub.                                                   |
| e-invoicing deadlines / retention by country             | `/resources/e-invoicing-and-record-keeping/`               | OWNER               | Cross-market reference; each country page links to it. |

**No new country pages.** Thin "[country] freelancer calculator" and
country-variant keyword pages remain explicitly rejected (plan §13,
`docs/seo-launch.md`). Only the eight configured markets have genuine localized
functionality.

## F. Deliberately not built

| Query cluster                                      | Decision | Why                                                                      |
| -------------------------------------------------- | -------- | ------------------------------------------------------------------------ |
| income tax / take-home / salary calculators        | NONE     | YMYL, no verified per-market data contract, no owner for annual updates. |
| contractor vs employee / IR35 / day-rate-to-salary | NONE     | Different product surface and real legal liability.                      |
| per-country late-payment interest pages            | NONE     | Thin programmatic pages forbidden until Search Console demand exists.    |
| `/search/` with `SearchAction` schema              | NONE     | The command palette is client-side and has no URL.                       |
| "best invoice software 2026" mega-list             | NONE     | Overlaps the roundup and invites unverified claims.                      |

---

## Change protocol

When a new page is approved, add it here **before** writing it, then record the
implementation in `SEO_CHANGELOG.md`. When a page is consolidated or retired,
add a permanent redirect in `public/_redirects` and update the owner here.
