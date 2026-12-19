/**
 * P7-02 / P7-03 / P7-04 — production-build assertions.
 *
 * Run with `PUBLIC_SITE_URL` set (the deploy workflow does). It proves the
 * artifact in `dist/` is the production shape before it is uploaded: every
 * sitemap and canonical URL uses the production origin, robots points at the
 * sitemap, the Pages control files exist, and `ads.txt` matches the configured
 * publisher id (or is explicitly still the placeholder).
 */
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { canonicalProblems, distFileForPath, parseRedirects } from './lib/canonical.mjs';
import { checkHeaders } from './lib/headers.mjs';

const DIST = 'dist';

function normalizeSite(value) {
  return value.replace(/\/+$/, '');
}

async function exists(path) {
  try {
    await readFile(path);
    return true;
  } catch {
    return false;
  }
}

async function xmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await xmlFiles(path)));
    else if (entry.name.endsWith('.xml')) files.push(path);
  }
  return files;
}

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await htmlFiles(path)));
    else if (entry.name.endsWith('.html')) files.push(path);
  }
  return files;
}

export async function checkProductionBuild({
  dist = DIST,
  siteUrl = process.env.PUBLIC_SITE_URL,
  adsenseClient = process.env.PUBLIC_ADSENSE_CLIENT ?? '',
  log = console.log,
} = {}) {
  if (!siteUrl) {
    throw new Error('PUBLIC_SITE_URL is required for the production check');
  }

  const site = normalizeSite(siteUrl);
  const problems = [];
  const warnings = [];

  let redirects = new Map();
  try {
    redirects = parseRedirects(await readFile(join(dist, '_redirects'), 'utf8'));
  } catch {
    // Reported as a missing asset below.
  }

  for (const file of await xmlFiles(dist)) {
    const xml = await readFile(file, 'utf8');
    for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const loc = match[1];
      if (!loc.startsWith(`${site}/`)) problems.push(`${file}: loc outside the site URL: ${loc}`);
    }
  }

  const home = await readFile(join(dist, 'index.html'), 'utf8');
  if (!home.includes(`rel="canonical" href="${site}/"`)) {
    problems.push(`dist/index.html: canonical is not ${site}/`);
  }
  if (/https?:\/\/(localhost|127\.0\.0\.1)/i.test(home)) {
    problems.push('dist/index.html: localhost URL in the production HTML');
  }

  const analytics = JSON.parse(await readFile('config/analytics.json', 'utf8'));
  for (const file of await htmlFiles(dist)) {
    const page = await readFile(file, 'utf8');
    const is404 = file.endsWith('404.html');
    const robotsMeta = /<meta\s+name="robots"\s+content="([^"]*)"/i.exec(page)?.[1] ?? '';
    const canonical = /<link\s+rel="canonical"\s+href="([^"]+)"/i.exec(page)?.[1] ?? '';

    if (is404) {
      if (!/noindex/i.test(robotsMeta)) problems.push(`${file}: 404 is missing noindex`);
      // A canonical on a 404 would point crawlers at a URL that is not a page.
      // The only acceptable value is the error page's own address.
      if (canonical && canonical !== `${site}/404`) {
        problems.push(`${file}: 404 canonical must be absent or ${site}/404, found ${canonical}`);
      }
    } else {
      if (/noindex/i.test(robotsMeta)) {
        problems.push(`${file}: accidental noindex on an indexable page`);
      }
      if (!canonical) {
        problems.push(`${file}: missing canonical`);
      } else {
        for (const problem of canonicalProblems({ canonical, site, redirects })) {
          problems.push(`${file}: ${problem}`);
        }

        let pathname = null;
        try {
          // eslint-disable-next-line no-undef
          pathname = new URL(canonical).pathname;
        } catch {
          // canonicalProblems already reported the invalid URL.
        }
        const relative = pathname ? distFileForPath(pathname) : null;
        if (!relative || !(await exists(join(dist, relative)))) {
          problems.push(`${file}: canonical has no built page: ${canonical}`);
        }
      }
    }

    const gtmCount = (page.match(/googletagmanager\.com\/gtm\.js/gi) ?? []).length;
    if (gtmCount !== 1) {
      problems.push(`${file}: expected exactly one Google tag, found ${gtmCount}`);
    }
    if (!page.includes(analytics.googleTagId)) {
      problems.push(`${file}: Google tag id ${analytics.googleTagId} is missing`);
    }
  }

  const robots = await readFile(join(dist, 'robots.txt'), 'utf8');
  if (/^Disallow:\s*\/\s*$/m.test(robots)) {
    problems.push('robots.txt: a Disallow: / rule blocks the public site');
  }
  if (!robots.includes(`Sitemap: ${site}/sitemap.xml`)) {
    problems.push(`robots.txt: missing Sitemap: ${site}/sitemap.xml`);
  }
  // One canonical sitemap only: a second declaration is the same URL set twice,
  // which splits the Search Console sitemap report.
  const sitemapLines = robots
    .split(/\r?\n/)
    .filter((line) => line.trimStart().startsWith('Sitemap:'));
  if (sitemapLines.length > 1) {
    problems.push(`robots.txt: declares ${sitemapLines.length} sitemaps, expected 1`);
  }

  if (!(await exists(join(dist, 'sitemap.xml')))) {
    problems.push('dist/sitemap.xml is missing');
  } else {
    const sitemap = await readFile(join(dist, 'sitemap.xml'), 'utf8');
    if (!/<urlset\b|<sitemapindex\b/.test(sitemap)) {
      problems.push('dist/sitemap.xml is not a sitemap document');
    }
  }

  const headersPath = join(dist, '_headers');
  if (!(await exists(headersPath))) {
    problems.push('dist/_headers is missing');
  } else {
    const headers = await readFile(headersPath, 'utf8');
    problems.push(...checkHeaders({ headers, siteUrl: site }));
    if (!headers.includes('https://www.googletagmanager.com')) {
      problems.push('_headers: CSP does not allow the Google tag host');
    }
    if (!headers.includes('https://www.google-analytics.com')) {
      problems.push('_headers: CSP does not allow the GA4 collect host');
    }
  }
  if (!(await exists(join(dist, '_redirects')))) problems.push('dist/_redirects is missing');

  const ads = await readFile(join(dist, 'ads.txt'), 'utf8');
  const publisher = /google\.com,\s*(pub-\d{16}),\s*DIRECT/i.exec(ads);
  if (!publisher) {
    problems.push('ads.txt: no google.com publisher line');
  } else if (adsenseClient) {
    const expected = /pub-\d{16}/i.exec(adsenseClient)?.[0];
    if (!expected) problems.push('PUBLIC_ADSENSE_CLIENT does not contain a pub-… id');
    else if (publisher[1].toLowerCase() !== expected.toLowerCase()) {
      problems.push(`ads.txt ${publisher[1]} does not match ${expected}`);
    }
  } else if (publisher[1] === 'pub-0000000000000000') {
    warnings.push('ads.txt still has the placeholder publisher id (ads are off)');
  }

  // AdSense checks that the site's own publisher tag carries the same id that
  // ads.txt authorises. Compare the file with the built page tag too, so a
  // hardcoded client and ads.txt can never drift while the env var is unset.
  if (publisher) {
    const pageClient =
      /adsbygoogle\.js\?client=ca-pub-(\d{16})/i.exec(home)?.[1] ??
      /<meta\s+name="google-adsense-account"\s+content="ca-pub-(\d{16})"/i.exec(home)?.[1];
    if (pageClient && `pub-${pageClient}`.toLowerCase() !== publisher[1].toLowerCase()) {
      problems.push(
        `ads.txt ${publisher[1]} does not match the page AdSense client pub-${pageClient}`,
      );
    }
  }

  if (problems.length > 0) {
    throw new Error(`production build is not shippable:\n- ${problems.join('\n- ')}`);
  }

  for (const warning of warnings) log(`warning: ${warning}`);
  log(`production: ${site} — sitemap, canonical, robots, headers, redirects and ads.txt agree`);
  return { site, warnings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await checkProductionBuild();
}
