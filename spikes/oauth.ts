/**
 * Sprint 0 spike — Google OIDC helpers for a Cloudflare Worker.
 *
 * Implements the parts that must be owned by us: state, nonce, PKCE, claim
 * checks and the cross-subdomain session cookie. The Worker will fetch Google's
 * JWKS at runtime; signature verification here takes the key set as an argument
 * so it can be tested offline.
 */

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function toBase64(bytes: Uint8Array): string {
  let output = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index] ?? 0;
    const second = bytes[index + 1] ?? 0;
    const third = bytes[index + 2] ?? 0;
    output += BASE64_ALPHABET[first >> 2];
    output += BASE64_ALPHABET[((first & 3) << 4) | (second >> 4)];
    output += index + 1 < bytes.length ? BASE64_ALPHABET[((second & 15) << 2) | (third >> 6)] : '=';
    output += index + 2 < bytes.length ? BASE64_ALPHABET[third & 63] : '=';
  }
  return output;
}

function fromBase64(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  let buffer = 0;
  let bufferLength = 0;
  const bytes: number[] = [];
  for (const character of normalized) {
    if (character === '=') break;
    const value = BASE64_ALPHABET.indexOf(character);
    if (value === -1) continue;
    buffer = (buffer << 6) | value;
    bufferLength += 6;
    if (bufferLength >= 8) {
      bufferLength -= 8;
      bytes.push((buffer >> bufferLength) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

export interface PkcePair {
  verifier: string;
  challenge: string;
}

export interface IdClaims {
  iss?: unknown;
  aud?: unknown;
  sub?: unknown;
  nonce?: unknown;
  exp?: unknown;
  iat?: unknown;
  email?: unknown;
  name?: unknown;
  picture?: unknown;
}

export interface ClaimExpectation {
  issuer: string;
  audience: string;
  nonce: string;
  now: number;
}

export type ClaimCheck =
  | { ok: true; googleSub: string }
  | { ok: false; code: string };

export function base64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function randomToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64Url(bytes);
}

export async function createPkce(): Promise<PkcePair> {
  const verifier = randomToken(32);
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(verifier));
  return { verifier, challenge: base64Url(new Uint8Array(digest)) };
}

export function buildAuthorizeUrl(options: {
  clientId: string;
  redirectUri: string;
  state: string;
  nonce: string;
  codeChallenge: string;
}): URL {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', options.clientId);
  url.searchParams.set('redirect_uri', options.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', options.state);
  url.searchParams.set('nonce', options.nonce);
  url.searchParams.set('code_challenge', options.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url;
}

export function verifyIdClaims(
  claims: IdClaims,
  expected: ClaimExpectation,
): ClaimCheck {
  if (claims.iss !== expected.issuer) return { ok: false, code: 'issuer' };
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audience.includes(expected.audience)) return { ok: false, code: 'audience' };
  if (claims.nonce !== expected.nonce) return { ok: false, code: 'nonce' };
  if (typeof claims.exp !== 'number' || claims.exp <= expected.now / 1000) {
    return { ok: false, code: 'expired' };
  }
  if (typeof claims.sub !== 'string' || claims.sub.length === 0) {
    return { ok: false, code: 'subject' };
  }
  return { ok: true, googleSub: claims.sub };
}

export interface JwkWithKid extends JsonWebKey {
  kid?: string;
  alg?: string;
}

export async function verifyIdTokenSignature(
  token: string,
  keys: readonly JwkWithKid[],
): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return false;

  try {
    const header = JSON.parse(decoder.decode(fromBase64(headerPart))) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) return false;
    const key = keys.find((candidate) => candidate.kid === header.kid);
    if (!key || key.kty !== 'RSA' || !key.n || !key.e) return false;

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      key,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const signature = fromBase64(signaturePart);
    const signatureBuffer = new ArrayBuffer(signature.byteLength);
    new Uint8Array(signatureBuffer).set(signature);
    return await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      signatureBuffer,
      encoder.encode(`${headerPart}.${payloadPart}`),
    );
  } catch {
    return false;
  }
}

/** Cookie for `api.soloyolotools.com`, readable by `soloyolotools.com` only as a cookie. */
export function sessionCookie(
  token: string,
  maxAgeSeconds = 30 * 24 * 60 * 60,
  domain = '.soloyolotools.com',
): string {
  return [
    `session=${token}`,
    'HttpOnly',
    'Secure',
    ...(domain ? [`Domain=${domain}`] : []),
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
  ].join('; ');
}

export function decodeClaims(token: string): IdClaims {
  const parts = token.split('.');
  const payloadPart = parts[1];
  if (!payloadPart) throw new Error('Invalid ID token');
  return JSON.parse(decoder.decode(fromBase64(payloadPart))) as IdClaims;
}
