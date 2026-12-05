# ADR-0004: Google-only authentication with opaque server-side sessions

- **Status:** Accepted — Sprint 0
- **Owner:** SoloYolo Pro

## Context

Free tools never require an account or email; Pro requires sign-in and one active workspace per user (§1.3, §3.1). There is no backend, auth, session layer, or email provider today (§2.1, §2.5), and the non-negotiable architecture forbids a separate auth vendor (architecture header). One trial per Google identity (`google_sub`) depends on a stable Google subject (§1.4, §6.10).

## Decision

- Use **Google OAuth 2.0 / OpenID Connect with the server-side authorization-code flow and PKCE**, requesting scopes `openid email profile`. Verify state, nonce, issuer, audience, ID-token signature, and expiry (§5.7, §8.2).
- Store only `google_sub`, email, name, and avatar URL; do not retain Google access tokens. Use separate Google OAuth clients for local, staging, and production (§5.7, §12.3).
- Issue an opaque 256-bit session token and store only its SHA-256 hash in `sessions`. Cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, `Domain=.soloyolotools.com`, `Path=/`. Session lifetime is 30 days absolute, rotated on login and revoked on logout (§5.7, §6.2).
- Apply CSRF protection with an `Origin` allowlist plus double-submit tokens for sensitive mutations, and rate-limit auth start/callback at 10/min/IP (§5.7, §7.17, §8.2).
- No passwords, password reset, client accounts, or email provider at launch; clients approve via secret links without an account (§8.2, §1.6, §3.1).

## Consequences

**Positive**

- The recorded tradeoff is faster, safer auth: no password storage, no reset flows, no email vendor (§5.14).
- A stable `google_sub` supports one-trial-per-identity abuse controls and distinguishes free (account-free) from Pro (opt-in) usage (§1.4, §6.10).
- Hashed opaque sessions, rotation, revocation, and CSRF limits address session-theft and replay threats (§8.1, §8.2).

**Negative**

- Non-Google users cannot use Pro — an explicit, accepted tradeoff (§5.7, §5.14).
- Dependency on Google OAuth consent screens and three separate clients; cross-subdomain cookie behavior needs verification (§12.3, §14).
- No account recovery path outside the user's Google account.

## Alternatives rejected

- **Email OTP / password** — a post-launch Sprint 7 candidate only if conversion data shows demand; not built at launch (§5.7, §14 Sprint 7, §15, §17).
- **A separate auth vendor or self-managed identity system** — forbidden by the non-negotiable architecture and unnecessary for one provider.
- **Client accounts** — a non-goal; public approval is token-scoped and requires no account (§1.6, §3.1).

## Verification / confirmation status

- **[Confirmed]** There is no existing auth or email provider, and free tools are account-free (§2.1, §2.5, §2.6).
- **[Assumption]** The first cohort is not dominated by non-Google users; measure conversion and revisit email OTP after launch if needed (§2.6, §15, §17).
- **[Open]** Create the Google Cloud project and OAuth clients for local/staging/production, and verify the callback plus session cookie across subdomains in Sprint 0 (§14).
- **[Decision]** Google-only is locked (§16 D-05).

## TASKPRO section references

§1.3, §1.4, §1.6, §2.1, §2.5, §2.6, §3.1, §5.7, §5.14, §6.2, §6.10, §7.2, §7.17, §8.1, §8.2, §12.3, §14 (Sprint 0, Sprint 7), §15, §16 (D-05), §17.
