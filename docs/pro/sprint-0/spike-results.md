# Sprint 0 — spike results (2026-12-05)

All work landed in the existing `soloyolo` repository. The free site's URLs, formulas, content, ads, consent and analytics were not changed. `pnpm verify` is green: secret scan, `astro check` (0 errors/warnings/hints), ESLint, **700 unit tests** (51 files) and a 40-page static build. The full Playwright suite is green too: **962 passed, 14 skipped** (the known Chromium-only PDF checks and the ad/CMP cases gated by P7-14), across desktop, mobile, tablet and four browsers.

## What ran locally

| Spike | Implementation | Result |
| --- | --- | --- |
| Turso `@libsql/client/web` + Drizzle migration | `spikes/libsql-drizzle/schema.ts`, generated `migrations/0000_*.sql`, `run.ts` | `drizzle-kit generate` produced clean SQL; applied to a local libSQL file; typed join returned the expected row; the partial unique index rejected a second active workspace. Remote Worker path still needs Turso credentials. |
| Frankfurter v2 | `spikes/frankfurter.ts`, `spikes/run-frankfurter.ts` | Live API verified for all seven required USD pairs: EUR, GBP, CAD, AUD, CHF, INR and AED. Provider attribution and rate direction were verified. **Important:** the current API is `/v2/rates`, not `/v1/latest`. |
| Tigris presigning | `spikes/tigris-presign.ts` | `aws4fetch` signs a virtual-hosted PUT/GET to `t3.storage.dev` with `X-Amz-Signature`, credential and expiry using Web Crypto only — Worker compatible. Real bucket PUT/GET still needs Tigris credentials. |
| Dodo webhook | `spikes/dodo-webhook.ts` | The SDK's `unwrap` verifies the raw body and the three webhook headers; an unsigned payload is rejected without throwing. A signed test event and live checkout still need Dodo test credentials. |
| Google OAuth | `spikes/oauth.ts`, `spikes/worker/index.ts` | State, nonce, PKCE (RFC 7636 vector), claim checks, RS256 JWK signature verification and the cross-subdomain session cookie are unit tested. The Hono Worker bundles (`wrangler deploy --dry-run`, 71.69 KiB / 18.73 KiB gzip) and `/health` returned 200 with the Pro CSP and `noindex` under `wrangler dev --local`. The real callback needs Google credentials. |
| Route CSP | `spikes/csp.ts` | `/app` and `/approve` get a strict hash-free CSP (`script-src 'self'`, `frame-src 'none'`, `connect-src` limited to the API and the private files domain), `X-Robots-Tag: noindex, nofollow`, and no ad, GTM or analytics origin. Verified in the live local Worker headers. |

## Frankfurter finding (recorded as D-36)

TASKPRO locks "Frankfurter v2 (`https://api.frankfurter.dev`)". That is the correct host, but the current v2 endpoint is `GET /v2/rates`, which returns one record per pair:

```json
{ "date": "2026-12-06", "base": "USD", "quote": "EUR", "rate": 0.92401,
  "providers": [{ "key": "ECB", "date": "2026-12-04", "rate": 0.92584 }] }
```

- `rate` is **quote units per one base unit**; the Worker inverts it with decimal arithmetic before storing `fx_rate_to_base`.
- `expand=providers` adds a per-record provider array. This is what `providers_json` stores.
- AED is covered, but by a synthesized peg row whose provider entries are all `excluded: true`. The blended rate is still usable for reporting; it must be attributed to Frankfurter and never republished as a standalone provider feed.
- No API key, monthly quota or monthly cost was needed for the verification. A `/v1/latest` call returned 404 for AED, so v1 must not be used.

## Still needed for the Sprint 0 acceptance gate

These are external and are being set up by the user; see [`provider-setup.md`](provider-setup.md):

- [ ] Google Cloud project and three OAuth clients (local/staging/production).
- [ ] Turso dev/staging/production databases and tokens; region latency measured from a Worker.
- [ ] Tigris buckets, access key and `files.soloyolotools.com` domain; real presigned PUT/GET.
- [ ] Dodo test account, KYC (India), two products, webhook endpoint and a signed test event.
- [ ] Cloudflare API token for CI and a Worker/staging route for `api.soloyolotools.com`.
- [ ] Provider secrets exported or placed in the gitignored `.env.pro.local` so the staging spikes can be re-run.

No production free-site file was changed by Sprint 0. The only tracked free-site changes are `package.json`/`pnpm-lock.yaml` (spike dev dependencies) and `.gitignore`/`eslint.config.js` (ignore generated Wrangler and SQLite files).
