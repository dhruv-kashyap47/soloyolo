import { describe, expect, it } from 'vitest';
import {
  base64Url,
  buildAuthorizeUrl,
  createPkce,
  decodeClaims,
  sessionCookie,
  verifyIdClaims,
  verifyIdTokenSignature,
} from '../../spikes/oauth';
import type { JwkWithKid } from '../../spikes/oauth';
import { appCsp, approvalCsp, proSecurityHeaders } from '../../spikes/csp';
import { objectUrl, presign } from '../../spikes/tigris-presign';
import { createWebhookVerifier } from '../../spikes/dodo-webhook';
import { normalizeQuote, REQUIRED_PAIRS } from '../../spikes/frankfurter';

const encoder = new TextEncoder();

function jsonPart(value: unknown): string {
  return base64Url(encoder.encode(JSON.stringify(value)));
}

describe('Sprint 0 — Google OIDC spike', () => {
  it('matches the RFC 7636 PKCE test vector', async () => {
    const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    const challenge = base64Url(
      new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(verifier))),
    );
    expect(challenge).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });

  it('generates a fresh verifier and a 256-bit challenge', async () => {
    const first = await createPkce();
    const second = await createPkce();
    expect(first.verifier).not.toBe(second.verifier);
    expect(first.challenge).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('builds an authorize URL with state, nonce and PKCE', () => {
    const url = buildAuthorizeUrl({
      clientId: 'client.apps.googleusercontent.com',
      redirectUri: 'https://api.soloyolotools.com/api/v1/auth/google/callback',
      state: 'state-123',
      nonce: 'nonce-123',
      codeChallenge: 'challenge-123',
    });
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(url.searchParams.get('scope')).toBe('openid email profile');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('state')).toBe('state-123');
  });

  it('checks issuer, audience, nonce, expiry and subject on the ID token', () => {
    const claims = {
      iss: 'https://accounts.google.com',
      aud: 'client.apps.googleusercontent.com',
      sub: 'google-sub-1',
      nonce: 'nonce-123',
      exp: 2_000_000_000,
      iat: 1_999_000_000,
    };
    const expected = {
      issuer: 'https://accounts.google.com',
      audience: 'client.apps.googleusercontent.com',
      nonce: 'nonce-123',
      now: 1_999_500_000_000,
    };
    expect(verifyIdClaims(claims, expected)).toEqual({ ok: true, googleSub: 'google-sub-1' });
    expect(verifyIdClaims({ ...claims, nonce: 'other' }, expected)).toEqual({
      ok: false,
      code: 'nonce',
    });
    expect(verifyIdClaims({ ...claims, exp: 1_900_000_000 }, expected)).toEqual({
      ok: false,
      code: 'expired',
    });
    expect(verifyIdClaims({ ...claims, aud: ['another-client'] }, expected)).toEqual({
      ok: false,
      code: 'audience',
    });
  });

  it('verifies an RS256 signature with a Google-style JWK and rejects a tampered token', async () => {
    const pair = await crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
      true,
      ['sign', 'verify'],
    );
    const jwk: JwkWithKid = {
      ...((await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey),
      kid: 'test-key',
      alg: 'RS256',
    };
    const header = jsonPart({ alg: 'RS256', kid: 'test-key', typ: 'JWT' });
    const payload = jsonPart({ sub: 'google-sub-1' });
    const signature = new Uint8Array(
      await crypto.subtle.sign(
        'RSASSA-PKCS1-v1_5',
        pair.privateKey,
        encoder.encode(`${header}.${payload}`),
      ),
    );
    const token = `${header}.${payload}.${base64Url(signature)}`;
    expect(await verifyIdTokenSignature(token, [jwk])).toBe(true);
    expect(decodeClaims(token).sub).toBe('google-sub-1');
    expect(await verifyIdTokenSignature(`${token}tampered`, [jwk])).toBe(false);
  });

  it('sets a cross-subdomain session cookie with HttpOnly and Secure', () => {
    const cookie = sessionCookie('opaque-token');
    expect(cookie).toContain('Domain=.soloyolotools.com');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).not.toContain('google');
  });
});

describe('Sprint 0 — route CSP spike', () => {
  it('has no unsafe-inline, third-party scripts, frames or analytics origin', () => {
    for (const policy of [appCsp(), approvalCsp()]) {
      expect(policy).not.toContain("'unsafe-inline'");
      expect(policy).not.toContain('googletagmanager');
      expect(policy).not.toContain('google-analytics');
      expect(policy).not.toContain('doubleclick');
      expect(policy).toContain("frame-src 'none'");
      expect(policy).toContain("connect-src 'self' https://api.soloyolotools.com");
    }
  });

  it('marks both Pro shells noindex and adds nosniff', () => {
    for (const path of ['/app/', '/approve/#token']) {
      const headers = proSecurityHeaders(path);
      expect(headers['X-Robots-Tag']).toBe('noindex, nofollow');
      expect(headers['X-Content-Type-Options']).toBe('nosniff');
    }
    expect(approvalCsp()).not.toContain('data:');
  });
});

describe('Sprint 0 — Tigris presigning spike', () => {
  it('builds a private bucket virtual-hosted URL', () => {
    const url = objectUrl({
      endpoint: 'https://t3.storage.dev',
      bucket: 'soloyolo-staging',
      key: 'ws/123/report.pdf',
    });
    expect(url.hostname).toBe('soloyolo-staging.t3.storage.dev');
    expect(url.pathname).toBe('/ws/123/report.pdf');
  });

  it('signs a PUT with a query signature and an expiry using Web Crypto', async () => {
    const url = await presign({
      bucket: 'soloyolo-staging',
      key: 'ws/123/report.pdf',
      method: 'PUT',
      contentType: 'application/pdf',
      accessKeyId: 'test-access-key',
      secretAccessKey: 'test-secret-key',
      expiresInSeconds: 600,
    });
    const signed = new URL(url);
    expect(signed.searchParams.get('X-Amz-Algorithm')).toBe('AWS4-HMAC-SHA256');
    expect(signed.searchParams.get('X-Amz-Signature')).toMatch(/^[a-f0-9]{64}$/);
    expect(signed.searchParams.get('X-Amz-Credential')).toContain('test-access-key');
  });
});

describe('Sprint 0 — Dodo webhook spike', () => {
  it('rejects an unsigned payload without throwing', () => {
    const verifier = createWebhookVerifier('test-webhook-secret');
    expect(
      verifier.verify('{"type":"subscription.active"}', {
        webhookId: 'evt_1',
        webhookSignature: 'bad-signature',
        webhookTimestamp: '1',
      }),
    ).toEqual({ ok: false });
  });
});

describe('Sprint 0 — Frankfurter spike', () => {
  it('normalizes a Frankfurter v2 record into base-per-quote with attribution', () => {
    const rate = normalizeQuote({
      date: '2026-12-04',
      base: 'USD',
      quote: 'EUR',
      rate: 0.92,
      providers: [{ key: 'ECB', date: '2026-12-04', rate: 0.92 }],
    });
    expect(rate.rate).toBe((1 / 0.92).toFixed(10));
    expect(rate.asOfDate).toBe('2026-12-04');
    expect(rate.providersJson).toBe('[{"key":"ECB","date":"2026-12-04","rate":0.92}]');
  });

  it('rejects an invalid rate instead of inventing a number', () => {
    expect(() =>
      normalizeQuote({ date: '2026-12-04', base: 'USD', quote: 'EUR', rate: 0 }),
    ).toThrow('Invalid rate');
  });

  it('covers every launch currency pair', () => {
    expect(REQUIRED_PAIRS).toEqual([
      ['USD', 'EUR'],
      ['USD', 'GBP'],
      ['USD', 'CAD'],
      ['USD', 'AUD'],
      ['USD', 'CHF'],
      ['USD', 'INR'],
      ['USD', 'AED'],
    ]);
  });
});
