import { test, expect, type APIRequestContext, type Page } from '@playwright/test';

import { ROUTES } from './routes';

/**
 * P5-09 / Gate 5: every route ships its own metadata, one h1 and a heading
 * outline that does not skip a level, and every internal link resolves.
 *
 * The per-route checks load each page in a real browser. The site-wide
 * aggregation (duplicate metadata, broken links, orphans) reads the built
 * HTML over HTTP instead: one test that navigated all 41 routes used to run
 * past Playwright's 30 second test timeout in WebKit, even though every page
 * was healthy. Static HTML is also the right source for link and metadata
 * aggregation, and keeps those checks fast and deterministic.
 */

interface PageMetadata {
  route: string;
  title: string;
  description: string;
  canonical: string;
}

async function readMetadata(page: Page, route: string): Promise<PageMetadata> {
  return {
    route,
    title: await page.title(),
    description: (await page.locator('meta[name="description"]').getAttribute('content')) ?? '',
    canonical: (await page.locator('link[rel="canonical"]').getAttribute('href')) ?? '',
  };
}

/**
 * Fetch a built page and fail with the route in the message if the build did
 * not emit it. The preview server serves `dist`, so this is the same document
 * the browser tests load.
 */
async function fetchHtml(request: APIRequestContext, route: string): Promise<string> {
  const response = await request.get(route);
  expect(response.status(), `status on ${route}`).toBe(200);
  return response.text();
}

/** Read one double-quoted attribute from the first tag matching `tag`. */
function readAttribute(html: string, tag: RegExp, attribute: string): string {
  const element = tag.exec(html)?.[0] ?? '';
  return new RegExp(`\\b${attribute}="([^"]*)"`).exec(element)?.[1] ?? '';
}

/** Read the document title from the built HTML. */
function readTitle(html: string): string {
  return /<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? '';
}

function readBuiltMetadata(html: string, route: string): PageMetadata {
  return {
    route,
    title: readTitle(html),
    description: readAttribute(html, /<meta\s+name="description"[^>]*>/i, 'content'),
    canonical: readAttribute(html, /<link\s+rel="canonical"[^>]*>/i, 'href'),
  };
}

for (const route of ROUTES) {
  test(`${route} has complete metadata and one heading outline`, async ({ page }) => {
    await page.goto(route);

    const metadata = await readMetadata(page, route);
    expect(metadata.title, `title on ${route}`).toContain('soloyolo');
    expect(metadata.description.length, `description length on ${route}`).toBeGreaterThanOrEqual(
      50,
    );
    expect(metadata.description.length, `description length on ${route}`).toBeLessThanOrEqual(160);
    expect(metadata.canonical, `canonical on ${route}`).toMatch(
      new RegExp(`${route.replaceAll('/', '\\/')}$`),
    );

    await expect(page.locator('h1'), `one h1 on ${route}`).toHaveCount(1);

    const levels = await page
      .locator('h1, h2, h3, h4, h5, h6')
      .evaluateAll((headings) => headings.map((heading) => Number(heading.tagName.slice(1))));

    expect(levels[0], `starts at h1 on ${route}`).toBe(1);
    for (let index = 1; index < levels.length; index += 1) {
      const previous = levels[index - 1] ?? 1;
      const current = levels[index] ?? 1;
      expect(
        current,
        `no skipped heading level on ${route} around h${previous} -> h${current}`,
      ).toBeLessThanOrEqual(previous + 1);
    }
  });
}

test('every route has unique, complete metadata', async ({ request }) => {
  const seen: PageMetadata[] = [];

  for (const route of ROUTES) {
    seen.push(readBuiltMetadata(await fetchHtml(request, route), route));
  }

  for (const entry of seen) {
    expect(entry.title, `title on ${entry.route}`).toContain('soloyolo');
    expect(entry.description.length, `description length on ${entry.route}`).toBeGreaterThanOrEqual(
      50,
    );
    expect(entry.description.length, `description length on ${entry.route}`).toBeLessThanOrEqual(
      160,
    );
    expect(entry.canonical, `canonical on ${entry.route}`).toMatch(
      new RegExp(`${entry.route.replaceAll('/', '\\/')}$`),
    );
  }

  const titles = seen.map((entry) => entry.title);
  expect(new Set(titles).size, `unique titles: ${titles.join(' | ')}`).toBe(titles.length);

  const descriptions = seen.map((entry) => entry.description);
  expect(new Set(descriptions).size, 'unique descriptions').toBe(descriptions.length);

  const canonicals = seen.map((entry) => entry.canonical);
  expect(new Set(canonicals).size, 'unique canonicals').toBe(canonicals.length);
});

test('every internal link resolves and every route has an inbound link', async ({ request }) => {
  const linksByRoute = new Map<string, Set<string>>();
  const allTargets = new Set<string>();

  for (const route of ROUTES) {
    const html = await fetchHtml(request, route);
    const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map((match) => match[1] ?? '');
    expect(hrefs.length, `anchors on ${route}`).toBeGreaterThan(0);

    const targets = new Set<string>();
    for (const href of hrefs) {
      if (!href.startsWith('/') || href.startsWith('//')) continue;
      const { pathname } = new URL(href, 'https://soloyolotools.com');
      if (pathname === route) continue;
      targets.add(pathname);
      allTargets.add(pathname);
    }

    linksByRoute.set(route, targets);
  }

  const checked = new Set<string>();
  for (const target of allTargets) {
    if (checked.has(target)) continue;
    checked.add(target);

    const response = await request.get(target, { maxRedirects: 5 });
    expect(response.status(), `internal link ${target} resolves`).toBeLessThan(400);
  }

  const linked = new Set<string>();
  for (const targets of linksByRoute.values()) {
    for (const target of targets) linked.add(target);
  }

  const orphans = ROUTES.filter((route) => route !== '/' && !linked.has(route));
  expect(orphans, `routes with no inbound link: ${orphans.join(', ')}`).toEqual([]);
});
