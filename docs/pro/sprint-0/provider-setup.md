# Sprint 0 — provider setup checklist

This is the account work you asked to do yourself. Complete it in this order, then set the environment variables listed at the end so I can run the real spikes. **Never put secrets in `TASKPRO.md`, `src/`, `docs/`, or any tracked file.** A gitignored `.env.pro.local` in the repo root is the most reliable way to make them visible to the agent; variables set only in a separate terminal are not inherited by the agent's shell.

Wrangler is already logged in as `7468dhruv@gmail.com` (account `c50c0cc04ad6e0bfea4db65b2b615b69`). That OAuth token can deploy a Worker, but GitHub Actions still needs a separate API token (step 5).

## 1. Google Cloud — three OAuth clients

Google-only sign-in is a locked decision (ADR-0004). Create **three** clients so staging and local never use production credentials.

1. Go to <https://console.cloud.google.com/> → **New Project**. Name: `soloyolo-pro` (or similar). Note the project ID.
2. **APIs & Services → Library** → enable **Google Identity Services** / the People API only if needed; OpenID Connect works with the default `openid email profile` scopes.
3. **APIs & Services → OAuth consent screen**: choose **External**, app name `SoloYolo`, user support email `foundersoffice@proton.me`, developer email the same, authorized domain `soloyolotools.com`. Add test users for staging/local (your Google account). Publishing status can stay **Testing** during Sprint 0.
4. **APIs & Services → Credentials → Create Credentials → OAuth client ID → Web application** — do this three times:

| Client name | Authorised JavaScript origins | Authorised redirect URIs |
| --- | --- | --- |
| `soloyolo-local` | `http://localhost:8787` | `http://localhost:8787/api/v1/auth/google/callback` |
| `soloyolo-staging` | `https://api-staging.soloyolotools.com`, `https://soloyolo.pages.dev` | `https://api-staging.soloyolotools.com/api/v1/auth/google/callback` |
| `soloyolo-production` | `https://api.soloyolotools.com`, `https://soloyolotools.com` | `https://api.soloyolotools.com/api/v1/auth/google/callback` |

5. Record each client ID and secret. The Worker uses the server-side authorization-code flow with state, nonce and PKCE; it stores only `google_sub`, email, name and avatar URL, never Google access tokens.

## 2. Turso — three databases

Turso is the only database (ADR-0002). Region is still an assumption: `aws-eu-west-1` (Ireland) is the planned primary; if your first cohort is India-heavy, use `aws-ap-south-1` before launch. Record the choice and measure p95 from the Worker.

1. Sign up at <https://turso.tech/> with the same Google account, create an organisation.
2. Create three databases: `soloyolo-local`, `soloyolo-staging`, `soloyolo-prod`. For staging/prod use group `aws-eu-west-1` (or India, per above). For local, a local SQLite file is also acceptable for the spike.
3. For each database, run `turso db show <name> --url` and `turso db tokens create <name>`; keep the `libsql://…` URL and token.
4. Enable a nightly logical backup / point-in-time recovery on the production database if the plan includes it; the Worker will additionally write compressed dumps to Tigris in Sprint 1.

## 3. Tigris — three private buckets plus a custom domain

Tigris is the only file store (ADR-0003). Buckets must stay **private**; all access is through presigned URLs.

1. Sign up at <https://www.tigrisdata.com/> with the same Google account and create a project.
2. Create three buckets: `soloyolo-local`, `soloyolo-staging`, `soloyolo-prod`. Do **not** enable public access.
3. Create an **Access Key** (S3-compatible) with read/write scoped to these buckets. Save the access key ID and secret. Endpoint: `https://t3.storage.dev`, region `auto`.
4. Add the custom domain `files.soloyolotools.com` to the project and point its CNAME at the value Tigris shows. In Cloudflare DNS, leave it **proxied** only if Tigris's TLS/certificate flow supports it; otherwise use **DNS only** until the certificate is issued. Record which mode you chose — this affects the CSP `img-src`/`connect-src` entries.
5. Note the free-tier limits. The app enforces 10 MB/file, 50 MB/workspace and 5 files/change request independently.

## 4. Dodo Payments — test-mode products and webhook

Dodo is merchant of record (ADR-0005). The internal 14-day trial is **not** a Dodo subscription.

1. Sign up at <https://dodopayments.com/> and complete **KYC**, especially if the operating entity is Indian. This is an explicit Sprint 0 acceptance criterion. Ask support to confirm merchant eligibility and the fee schedule; the model assumes 5% + fixed fee until confirmed.
2. Switch to **Test mode**. Create two subscription products:
   - `Pro Monthly` — $9 USD, recurring monthly.
   - `Pro Annual` — $90 USD, recurring yearly.
3. Copy each product ID. Set the return URL to `https://soloyolotools.com/app/#/billing/success` in production and the staging equivalent in test mode.
4. Create a webhook endpoint `https://api-staging.soloyolotools.com/api/v1/webhooks/dodo` subscribing to: `subscription.active`, `subscription.renewed`, `subscription.cancelled`, `subscription.on_hold`, `subscription.expired`, `payment.succeeded`, `payment.failed`, `refund.*`. Copy the webhook signing secret.
5. Create a **test-mode API key**. Do not create a live key until launch.
6. Confirm in Dodo's docs/UI that hosted checkout is available (top-level navigation, no embedded card fields) and that the customer portal URL can be generated server-side.

## 5. Cloudflare — API token and Worker route

1. In **Cloudflare dashboard → My Profile → API Tokens → Create Token**, use the **Edit Cloudflare Workers** template, then add: `Zone:Zone Settings:Read` and `Zone:DNS:Edit` for `soloyolotools.com` if you want the deploy workflow to manage DNS later. Set an expiry you are comfortable rotating.
2. Copy the token. GitHub Actions needs repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (`c50c0cc04ad6e0bfea4db65b2b615b69`).
3. The Worker itself will be `soloyolo-api` (staging: `soloyolo-api-staging`) with a route on `api.soloyolotools.com/api/v1/*`. Add the DNS record for `api` and `api-staging` as proxied CNAMEs to your `workers.dev` host, or let Wrangler create the route after the Worker is deployed. I will do the Wrangler deploy once the token is present.
4. Add `files.soloyolotools.com` DNS from step 3 if not already present.

## 6. Make the values visible to the agent

Preferred: create the ignored file `.env.pro.local` in the repo root with `KEY=value` lines. `.gitignore` already ignores `.env.*`. I will only read the values needed by a spike and will never print or commit them.

If you insist on shell variables, export them in the environment that launched OpenCode (a fresh terminal started afterwards will not be inherited by the agent). Verify by asking me to run `node -e "console.log(!!process.env.GOOGLE_CLIENT_ID_LOCAL)"` — it must print `true`.

### Variable names

```text
# Google (three environments)
GOOGLE_CLIENT_ID_LOCAL=...
GOOGLE_CLIENT_SECRET_LOCAL=...
GOOGLE_REDIRECT_URI_LOCAL=http://localhost:8787/api/v1/auth/google/callback
GOOGLE_CLIENT_ID_STAGING=...
GOOGLE_CLIENT_SECRET_STAGING=...
GOOGLE_REDIRECT_URI_STAGING=https://api-staging.soloyolotools.com/api/v1/auth/google/callback
GOOGLE_CLIENT_ID_PROD=...
GOOGLE_CLIENT_SECRET_PROD=...
GOOGLE_REDIRECT_URI_PROD=https://api.soloyolotools.com/api/v1/auth/google/callback

# Turso
TURSO_LOCAL_URL=libsql://soloyolo-local-....turso.io
TURSO_LOCAL_TOKEN=...
TURSO_STAGING_URL=libsql://soloyolo-staging-....turso.io
TURSO_STAGING_TOKEN=...
TURSO_PROD_URL=libsql://soloyolo-prod-....turso.io
TURSO_PROD_TOKEN=...
TURSO_PRIMARY_REGION=aws-eu-west-1

# Tigris
TIGRIS_ENDPOINT=https://t3.storage.dev
TIGRIS_REGION=auto
TIGRIS_ACCESS_KEY_ID=...
TIGRIS_SECRET_ACCESS_KEY=...
TIGRIS_BUCKET_LOCAL=soloyolo-local
TIGRIS_BUCKET_STAGING=soloyolo-staging
TIGRIS_BUCKET_PROD=soloyolo-prod

# Dodo (test mode)
DODO_API_KEY_TEST=...
DODO_WEBHOOK_SECRET_TEST=...
DODO_PRODUCT_MONTHLY_TEST=pdt_...
DODO_PRODUCT_ANNUAL_TEST=pdt_...

# Cloudflare
CLOUDFLARE_API_TOKEN=...
CLOUDFLARE_ACCOUNT_ID=c50c0cc04ad6e0bfea4db65b2b615b69
```

`SESSION_SECRET` / `CSRF_SECRET` are not vendor credentials: generate 32 random bytes locally (`openssl rand -base64 32`) and store them as Worker secrets with `wrangler secret put`, never in this repo.

## Acceptance evidence to record

- [ ] Dodo India merchant eligibility and fees confirmed (screenshot or support reply).
- [ ] Turso p95 from a Worker measured and primary region recorded.
- [ ] Tigris presigned PUT/GET confirmed on Workers; bucket is private.
- [ ] Frankfurter pairs (USD base ↔ EUR, GBP, CAD, AUD, CHF, INR, AED and any other engagement currency) verified; rate direction, `expand=providers` and fallback recorded.
- [ ] Google OAuth callback and cross-subdomain session cookie confirmed.
- [ ] Route-specific CSP for `/app` and `/approve` confirmed; no ad/GTM origins.
- [ ] No change to the free site's URLs, content, ads, consent or analytics.
