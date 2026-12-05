/**
 * Sprint 0 spike — route-specific CSP for /app and /approve.
 *
 * The free site keeps its existing generated hash-based CSP. These headers are
 * for the two Pro shells only: no ads, no GTM, no analytics, no inline scripts,
 * no frames and no third-party script origins. Both shells are noindex.
 */

const BASE_DIRECTIVES = {
  'default-src': "'self'",
  'script-src': "'self'",
  'style-src': "'self'",
  'img-src': "'self' data: https://files.soloyolotools.com",
  'connect-src': "'self' https://api.soloyolotools.com",
  'font-src': "'self'",
  'frame-src': "'none'",
  'worker-src': "'none'",
  'object-src': "'none'",
  'base-uri': "'self'",
  'form-action': "'self'",
  'frame-ancestors': "'none'",
} as const;

export function appCsp(): string {
  return Object.entries(BASE_DIRECTIVES)
    .map(([name, value]) => `${name} ${value}`)
    .join('; ');
}

export function approvalCsp(): string {
  // The public approval shell needs the same API and no more; it deliberately
  // omits data: images and any analytics-capable source.
  return Object.entries(BASE_DIRECTIVES)
    .map(([name, value]) => {
      const directive = name === 'img-src' ? "img-src 'self' https://files.soloyolotools.com" : `${name} ${value}`;
      return directive;
    })
    .join('; ');
}

export function proSecurityHeaders(pathname: string): Record<string, string> {
  const policy = pathname.startsWith('/approve/') ? approvalCsp() : appCsp();
  return {
    'Content-Security-Policy': policy,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'geolocation=(), camera=(), microphone=(), payment=()',
    'X-Robots-Tag': 'noindex, nofollow',
    'Cross-Origin-Opener-Policy': 'same-origin',
  };
}
