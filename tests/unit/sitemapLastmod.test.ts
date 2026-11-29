import { describe, expect, it } from 'vitest';
import { join, resolve } from 'node:path';

import { sitemapLastmodFor, sitemapPageFile } from '../../scripts/lib/sitemap-lastmod.mjs';

const ROOT = resolve('dist');

describe('sitemapLastmodFor', () => {
  it('reads a date-only dateModified from page JSON-LD', () => {
    expect(
      sitemapLastmodFor('<script>{"@type":"WebPage","dateModified":"2026-11-22"}</script>'),
    ).toBe('2026-11-22');
  });

  it('reads a full timestamp and ignores unrelated dates', () => {
    expect(
      sitemapLastmodFor('<script>{"datePublished":"2026-01-01","dateModified":"2026-11-22T09:15:00Z"}</script>'),
    ).toBe('2026-11-22T09:15:00Z');
    expect(sitemapLastmodFor('<script>{"datePublished":"2026-01-01"}</script>')).toBeNull();
  });

  it('returns null when the page declares no dateModified', () => {
    expect(sitemapLastmodFor('<html><head><title>No date</title></head></html>')).toBeNull();
  });
});

describe('sitemapPageFile', () => {
  it('maps a directory URL to its index.html', () => {
    expect(sitemapPageFile(ROOT, 'https://soloyolotools.com/countries/')).toBe(
      join(ROOT, 'countries', 'index.html'),
    );
  });

  it('maps the site root to the top-level index.html', () => {
    expect(sitemapPageFile(ROOT, 'https://soloyolotools.com/')).toBe(join(ROOT, 'index.html'));
  });

  it('keeps a normalised URL inside the build root', () => {
    const file = sitemapPageFile(ROOT, 'https://soloyolotools.com/../package.json');
    expect(file).toBe(join(ROOT, 'package.json', 'index.html'));
    expect(file?.startsWith(`${ROOT}\\`) || file?.startsWith(`${ROOT}/`)).toBe(true);
  });

  it('rejects an encoded backslash traversal and a malformed URL', () => {
    expect(sitemapPageFile(ROOT, 'https://soloyolotools.com/%2e%2e%5cpackage.json')).toBeNull();
    expect(sitemapPageFile(ROOT, 'not a url')).toBeNull();
  });
});
