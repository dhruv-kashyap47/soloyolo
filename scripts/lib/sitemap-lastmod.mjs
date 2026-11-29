import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { URL } from 'node:url';

/**
 * Add `<lastmod>` to the sitemap for pages that declare a real content date.
 *
 * The site only has a date for content that a person re-checked: the country
 * guides carry `dateModified` from their `verifiedOn` day, and the
 * e-invoicing reference carries the day its sources were checked. Copying
 * that value keeps the sitemap honest. Pages without a date are left alone
 * rather than stamped with the build time, because a lastmod that changes on
 * every deploy teaches crawlers to ignore the field.
 */

const DATE_MODIFIED = /"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2}(?:T[^"]+)?)"/;

/** The verified content date declared in a page's JSON-LD, or null. */
export function sitemapLastmodFor(html) {
  const match = DATE_MODIFIED.exec(html);
  return match ? match[1] : null;
}

/** Map a sitemap URL to the built HTML file that serves it. */
export function sitemapPageFile(dist, loc) {
  let pathname;
  try {
    pathname = new URL(loc).pathname;
  } catch {
    return null;
  }

  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const segments = decoded.split(/[/\\]+/).filter(Boolean);
  if (segments.includes('..')) return null;

  return join(dist, ...segments, 'index.html');
}

export async function stampSitemapLastmod({ dist = 'dist', log = console.log } = {}) {
  const entries = await readdir(dist, { withFileTypes: true });
  const chunks = entries
    .filter((entry) => entry.isFile() && /^sitemap-\d+\.xml$/.test(entry.name))
    .map((entry) => entry.name);

  let stamped = 0;
  let considered = 0;

  for (const name of chunks) {
    const filePath = join(dist, name);
    const xml = await readFile(filePath, 'utf8');
    let output = xml;

    for (const match of xml.matchAll(/<url>[\s\S]*?<\/url>/g)) {
      considered += 1;
      const block = match[0];
      if (block.includes('<lastmod>')) continue;

      const loc = /<loc>([^<]+)<\/loc>/.exec(block)?.[1];
      if (!loc) continue;

      const pageFile = sitemapPageFile(dist, loc);
      if (!pageFile) continue;

      let html;
      try {
        html = await readFile(pageFile, 'utf8');
      } catch {
        continue;
      }

      const date = sitemapLastmodFor(html);
      if (!date) continue;

      output = output.replace(block, block.replace('</url>', `<lastmod>${date}</lastmod></url>`));
      stamped += 1;
    }

    if (output !== xml) await writeFile(filePath, output, 'utf8');
  }

  log(`sitemap: ${stamped}/${considered} URLs carry a verified lastmod`);
  return { stamped, considered };
}
