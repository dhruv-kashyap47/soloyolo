/**
 * P7-03 — generate `dist/_headers` from the real inline scripts and the P7-14
 * third-party allowlist.
 *
 * Cloudflare Pages serves this file as response headers. Hashing the inline
 * scripts at build time lets the CSP stay strict: no `'unsafe-inline'` in
 * `script-src`, and the only cross-origin hosts are the captured CMP/ad
 * origins (empty until P7-14).
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { buildCsp, inlineScriptHashes, inlineStyleHashes, renderHeaders } from './lib/csp.mjs';

const DIST = 'dist';
const ALLOWLIST = 'config/third-party.json';
const ANALYTICS = 'config/analytics.json';
// Static host rules live in public/_headers so they are visible in the repo.
// They are merged into the generated file because the CSP hashes must be
// computed at build time and the generator owns dist/_headers.
const STATIC_HEADERS = 'public/_headers';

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

export async function buildHeaders({
  dist = DIST,
  allowlistPath = ALLOWLIST,
  reportUrl = process.env.PUBLIC_CSP_REPORT_URL,
  log = console.log,
} = {}) {
  const allowlist = JSON.parse(await readFile(allowlistPath, 'utf8'));
  const origins = [...(allowlist.cmp ?? []), ...(allowlist.adStack ?? [])];
  const analytics = JSON.parse(await readFile(ANALYTICS, 'utf8'));

  const files = await htmlFiles(dist);
  if (files.length === 0) throw new Error(`no HTML files in ${dist}: run astro build first`);

  const hashes = new Set();
  // AdSense injects one stable inline style at runtime; its hash is captured in
  // the allowlist because it is not present in any built HTML file.
  const styleHashes = new Set(allowlist.styleHashes ?? []);
  for (const file of files) {
    const html = await readFile(file, 'utf8');
    for (const hash of inlineScriptHashes(html)) hashes.add(hash);
    for (const hash of inlineStyleHashes(html)) styleHashes.add(hash);
  }

  const csp = buildCsp({
    scriptHashes: [...hashes],
    styleHashes: [...styleHashes],
    unsafeHashes: (allowlist.styleHashes ?? []).length > 0,
    originsByDirective: allowlist.cspOrigins ?? {},
    // The global list is the network-test contract, not the CSP policy: adding
    // it here would duplicate every ad origin in every directive.
    origins: allowlist.cspOrigins ? [] : origins,
    analytics: {
      script: analytics.scriptOrigins,
      connect: analytics.connectOrigins,
      img: analytics.imgOrigins,
      frame: analytics.frameOrigins,
    },
    reportUrl,
  });
  // Cloudflare Pages ignores any header line longer than 2,000 characters,
  // including the two-space indent and the header name. Fail the build rather
  // than ship a site with no CSP at all.
  const cspLineLength = '  Content-Security-Policy: '.length + csp.length;
  if (cspLineLength > 2000) {
    throw new Error(
      `CSP header line is ${cspLineLength} characters (Cloudflare Pages limit: 2000)`,
    );
  }

  const siteUrl = (process.env.PUBLIC_SITE_URL ?? 'https://soloyolotools.com').replace(/\/+$/, '');
  let headers = renderHeaders({ csp, siteUrl, reportUrl });

  // Preserve the checked-in host rules. They are appended after the generated
  // blocks so a noindex for a preview alias is never overridden by an earlier
  // index/follow rule.
  let staticRules = '';
  try {
    staticRules = (await readFile(STATIC_HEADERS, 'utf8')).trim();
  } catch {
    /* no static file: generated rules still cover every Pages project */
  }
  if (staticRules) headers = `${headers.trimEnd()}\n\n${staticRules}\n`;
  await writeFile(join(dist, '_headers'), headers, 'utf8');

  log(
    `headers: ${files.length} pages, ${hashes.size} inline-script hashes, ` +
      `${styleHashes.size} inline-style hashes, ` +
      `${origins.length} captured third-party origins, ` +
      `CSP reports ${reportUrl ? 'enabled' : 'off'}, ` +
      `Google tag ${analytics.googleTagId} -> ${join(dist, '_headers')}`,
  );
  return { csp, hashes: [...hashes], origins, siteUrl };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await buildHeaders();
}
