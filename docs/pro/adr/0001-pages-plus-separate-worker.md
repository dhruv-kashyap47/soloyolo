# ADR-0001: Cloudflare Pages front end with a separate Hono Worker API

- **Status:** Accepted — Sprint 0
- **Owner:** SoloYolo Pro

## Context

SoloYolo today is an Astro 7.4 static site deployed on Cloudflare Pages from `dist/`, with Preact islands, strict route headers, redirects, a sitemap, SEO checks, consent-gated ads/analytics, and a hash-based CSP (`connect-src 'self'`, `frame-src 'none'`, `worker-src 'none'`). There is no backend, database, auth, session layer, or server-side storage (§2.1, §2.2, §2.5, §2.6).

Pro adds an opt-in cloud workspace: a static `/app/` shell and a public `/approve/` shell served from the same domain, plus a versioned JSON API at `https://api.soloyolotools.com`. The free site must not change behavior, URLs, formulas, content, local-only data handling, ads, or analytics; app/approval routes must be `noindex`, ad-free, and GTM-free (§1.3, §2.4, §3.1, §9.8).

Pages gives unlimited static requests for the SEO site, and a separate Worker isolates API failures from the free tools (§5.2).

## Decision

- Keep the free site, Pro marketing pages, and the `/app/` and `/approve/` shells as static Cloudflare Pages. Run one Hono Worker at `api.soloyolotools.com` for the `/api/v1` JSON API (§5.1, §5.2, §5.4, §12.1).
- `/app/` and `/approve/` are static Astro shells mounting a Preact app; use hash routing (`/app/#/...`) to avoid SPA rewrite and 404 complexity on Pages, and read the approval token from the URL fragment (§5.3).
- Accept CORS, a `.soloyolotools.com` cookie domain, and route-specific CSP as the managed cost of this split. Use top-level navigation to the Dodo checkout URL (not a form POST) so the existing `form-action 'self'` CSP stays strict (§5.2, §5.8).
- Do not use Astro SSR on Workers: the app has no server-rendered SEO pages. A single Worker with static assets is a later consolidation option, not part of the MVP (§5.2).
- Build one application and one data model with two templates, not five separate applications (§4.1, §1.6).

## Consequences

**Positive**

- The mature free-site deployment, headers, redirects, sitemap, and SEO checks are left untouched; lower migration risk (§5.2, §5.14).
- Unlimited static requests for the SEO site; API failures cannot take down free tools (§5.2).
- No SPA rewrite/404 handling on Pages; existing design tokens and form components are reused (§5.3, §11.1).
- Strict CSP is preserved, including on app/approval routes (§9.8, §13.8).

**Negative**

- CORS, cross-subdomain session cookies, and route-specific CSP requires deliberate work and Sprint 0 verification (§5.2, §14).
- Two deploy pipelines: Pages via GitHub Actions plus the Worker via Wrangler (§12.2).
- No server-rendered SEO for `/app/` and `/approve/` (accepted; these routes are `noindex`).

## Alternatives rejected

- **Astro SSR on Workers** — unnecessary for app/approval pages and would couple the app to the API tier (§5.2).
- **A single Worker serving static assets** — explicitly deferred; higher migration risk for the free site (§5.2, §5.14).
- **Five separate applications** — would duplicate clients, projects, billing, approvals, navigation, onboarding, and tests (§4.1, §1.6).
- **Moving free tools onto the API** — violates the free-site invariants (§2.4, §3.1).

## Verification / confirmation status

- **[Confirmed]** The free site is static, client-side, has no backend, and uses strict hash-based CSP with fail-closed consent gating (§2.6, §2.1, §2.2, §2.5).
- **[Confirmed]** Pages provides unlimited static requests and the separate Worker isolates API failures (§5.2).
- **[Assumption / Open]** The CORS, cross-subdomain cookie, and route-specific CSP approach must be proven by the Sprint 0 spikes; Sprint 0 acceptance requires "CSP/CORS approach confirmed" (§14).
- **[Decision]** The Pages + separate Worker topology is locked and is not reopened without a new decision entry (§16).

## TASKPRO section references

§2.1, §2.2, §2.4, §2.5, §2.6, §3.1, §4.1, §5.1–5.4, §5.8, §9.8, §11.1, §12.1, §12.2, §13.8, §14 (Sprint 0).
