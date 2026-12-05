/**
 * Sprint 0 spike — Hono Worker proving the Google authorization-code flow,
 * session cookie across subdomains and route CSP. It is not the Sprint 1 API.
 *
 * Secrets are read from Wrangler secrets / .dev.vars and never logged.
 */

import { Hono } from 'hono';
import {
  buildAuthorizeUrl,
  createPkce,
  decodeClaims,
  randomToken,
  sessionCookie,
  verifyIdClaims,
  verifyIdTokenSignature,
} from '../oauth';
import { proSecurityHeaders } from '../csp';

interface Env {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REDIRECT_URI: string;
  GOOGLE_ISSUER: string;
  GOOGLE_JWKS_URL: string;
  SESSION_DOMAIN: string;
}

interface IdTokenResponse {
  id_token?: string;
  access_token?: string;
}

interface Jwks {
  keys: JsonWebKey[];
}

const app = new Hono<{ Bindings: Env }>();

app.use('*', async (c, next) => {
  await next();
  for (const [name, value] of Object.entries(proSecurityHeaders(c.req.path))) {
    c.res.headers.set(name, value);
  }
  c.res.headers.set('X-Request-Id', randomToken(8));
});

app.get('/health', (c) =>
  c.json({ ok: true, service: 'soloyolo-api-spike', time: new Date().toISOString() }),
);

app.get('/api/v1/auth/google/start', async (c) => {
  const state = randomToken();
  const nonce = randomToken();
  const pkce = await createPkce();
  const url = buildAuthorizeUrl({
    clientId: c.env.GOOGLE_CLIENT_ID,
    redirectUri: c.env.GOOGLE_REDIRECT_URI,
    state,
    nonce,
    codeChallenge: pkce.challenge,
  });
  const jar = [
    `spike_oauth=${encodeURIComponent(JSON.stringify({ state, nonce, verifier: pkce.verifier }))}`,
    'HttpOnly',
    'Secure',
    'SameSite=Lax',
    'Path=/',
    'Max-Age=600',
  ].join('; ');
  c.header('Set-Cookie', jar);
  return c.redirect(url.toString());
});

app.get('/api/v1/auth/google/callback', async (c) => {
  const code = c.req.query('code');
  const state = c.req.query('state');
  const cookie = c.req.header('Cookie') ?? '';
  const raw = cookie.match(/spike_oauth=([^;]+)/)?.[1];
  const pending = raw ? (JSON.parse(decodeURIComponent(raw)) as { state: string; nonce: string; verifier: string }) : null;
  if (!code || !state || !pending || state !== pending.state) {
    return c.json({ error: { code: 'bad_request', message: 'Invalid OAuth state' } }, 400);
  }

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: c.env.GOOGLE_CLIENT_ID,
      client_secret: c.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: c.env.GOOGLE_REDIRECT_URI,
      grant_type: 'authorization_code',
      code_verifier: pending.verifier,
    }),
  });
  if (!tokenResponse.ok) {
    return c.json({ error: { code: 'unauthorized', message: 'Token exchange failed' } }, 401);
  }
  const tokens = (await tokenResponse.json()) as IdTokenResponse;
  if (!tokens.id_token) {
    return c.json({ error: { code: 'unauthorized', message: 'Missing ID token' } }, 401);
  }

  const jwksResponse = await fetch(c.env.GOOGLE_JWKS_URL);
  const jwks = (await jwksResponse.json()) as Jwks;
  if (!(await verifyIdTokenSignature(tokens.id_token, jwks.keys))) {
    return c.json({ error: { code: 'unauthorized', message: 'Invalid ID token signature' } }, 401);
  }
  const claims = decodeClaims(tokens.id_token);
  const checked = verifyIdClaims(claims, {
    issuer: c.env.GOOGLE_ISSUER,
    audience: c.env.GOOGLE_CLIENT_ID,
    nonce: pending.nonce,
    now: Date.now(),
  });
  if (!checked.ok) {
    return c.json({ error: { code: 'unauthorized', message: 'Invalid ID token claims' } }, 401);
  }

  c.header('Set-Cookie', sessionCookie(randomToken(32), 30 * 24 * 60 * 60, c.env.SESSION_DOMAIN));
  return c.json({ ok: true, googleSub: checked.googleSub });
});

export default app;
