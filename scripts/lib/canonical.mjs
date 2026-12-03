/**
 * Pure checks shared by the production-build assertion.
 *
 * A canonical is only useful when it names a URL that returns 200 on the
 * production host. A canonical that points at a `_redirects` source (or at a
 * path the build did not emit) tells Google to index a redirect, which is the
 * `Page with redirect` coverage reason. These helpers keep that impossible.
 */

/**
 * Parse the Cloudflare Pages `_redirects` file into a source-path map.
 *
 * @param {string} text
 * @returns {Map<string, { to: string, status: string }>}
 */
export function parseRedirects(text) {
  const redirects = new Map();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [from, to, status] = line.split(/\s+/);
    if (!from || !to || !status) continue;
    redirects.set(from, { to, status });
  }
  return redirects;
}

/**
 * The built file that serves a URL path.
 *
 * `/` is `index.html`, a trailing slash is a directory index, and a path with a
 * file extension is the asset itself. An extensionless path is treated as a
 * directory index because that is how Astro's directory build renders it.
 *
 * @param {string} pathname
 * @returns {string | null} a `dist/`-relative path, or null for an invalid path
 */
export function distFileForPath(pathname) {
  if (typeof pathname !== 'string' || !pathname.startsWith('/')) return null;

  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const clean = decoded.replace(/^\/+/, '');
  if (clean.split('/').includes('..')) return null;
  if (clean === '') return 'index.html';
  if (clean.endsWith('/')) return `${clean}index.html`;
  if (/\.[a-z0-9]+$/i.test(clean)) return clean;
  return `${clean}/index.html`;
}

/**
 * Problems with one page canonical. Existence is checked by the caller because
 * this helper has no filesystem access.
 *
 * @param {{ canonical: string, site: string, redirects: Map<string, { to: string, status: string }> }} options
 * @returns {string[]}
 */
export function canonicalProblems({ canonical, site, redirects }) {
  const problems = [];

  let url;
  try {
    // eslint-disable-next-line no-undef
    url = new URL(canonical);
  } catch {
    return [`canonical is not an absolute URL: ${canonical}`];
  }

  if (url.origin !== site) {
    problems.push(`canonical is outside the production origin: ${canonical}`);
  }

  const redirect = redirects.get(url.pathname);
  if (redirect) {
    problems.push(
      `canonical points at a ${redirect.status} redirect: ${url.pathname} -> ${redirect.to}`,
    );
  }

  if (url.pathname !== '/' && !url.pathname.endsWith('/')) {
    problems.push(`canonical does not use the trailing-slash form: ${canonical}`);
  }

  return problems;
}
