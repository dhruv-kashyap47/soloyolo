import { test, expect } from '@playwright/test';
import { ROUTES } from './routes';

test('robots.txt allows crawling and points at the sitemap', async ({ request }) => {
  const response = await request.get('/robots.txt');
  expect(response.status()).toBe(200);

  const body = await response.text();
  expect(body).toContain('User-agent: *');
  expect(body).toContain('Allow: /');
  for (const crawler of [
    'Googlebot',
    'AdsBot-Google',
    'Mediapartners-Google',
    'Bingbot',
    'GPTBot',
    'ClaudeBot',
    'PerplexityBot',
    'Google-Extended',
    'Applebot-Extended',
  ]) {
    expect(body).toContain(`User-agent: ${crawler}\nAllow: /\nAllow: /ads.txt`);
  }

  // Nothing may be disallowed: this site has no private paths.
  expect(body).not.toMatch(/^\s*Disallow:/m);

  // Exactly one sitemap, the canonical /sitemap.xml. A second declaration only
  // splits the Search Console report.
  const sitemapLines = body
    .split(/\r?\n/)
    .filter((line) => line.trimStart().startsWith('Sitemap:'));
  expect(sitemapLines).toHaveLength(1);
  expect(sitemapLines[0]?.trim()).toMatch(/^Sitemap: https?:\/\/\S+\/sitemap\.xml$/);
});

test('ads.txt is served at the root with the same publisher id as the page tag', async ({
  request,
  page,
}) => {
  const response = await request.get('/ads.txt');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/plain');

  const body = await response.text();
  expect(body.trim()).toBe('google.com, pub-5410502245448897, DIRECT, f08c47fec0942fa0');

  await page.goto('/');
  const src = await page
    .locator('head script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')
    .first()
    .getAttribute('src');
  expect(src).toContain('client=ca-pub-5410502245448897');

  const verification = await page
    .locator('head meta[name="google-adsense-account"]')
    .getAttribute('content');
  expect(verification).toBe('ca-pub-5410502245448897');
});

test('sitemap.xml is a valid URL set', async ({ request }) => {
  const response = await request.get('/sitemap.xml');
  expect(response.status()).toBe(200);

  const body = await response.text();
  expect(body).toContain('<urlset');
  expect(body).toContain('/calculators/hourly-rate-calculator/');
  expect(body).toContain('/generators/invoice-generator/');
  expect(body).not.toContain('/404/');
});

test('sitemap index and child sitemap are reachable', async ({ request }) => {
  const index = await request.get('/sitemap-index.xml');
  expect(index.status()).toBe(200);
  expect(await index.text()).toContain('/sitemap-0.xml');

  const child = await request.get('/sitemap-0.xml');
  expect(child.status()).toBe(200);

  const body = await child.text();
  expect(body).toContain('/calculators/hourly-rate-calculator/');
  expect(body).toContain('/calculators/freelance-rate-calculator/');
  expect(body).toContain('/calculators/project-profit-calculator/');
  expect(body).toContain('/calculators/markup-vs-margin-calculator/');
  expect(body).toContain('/calculators/payment-processing-fee-calculator/');
  expect(body).toContain('/calculators/vat-gst-sales-tax-calculator/');
  expect(body).toContain('/calculators/retainer-pricing-calculator/');
  expect(body).toContain('/calculators/break-even-calculator/');
  expect(body).toContain('/calculators/');
  expect(body).toContain('/countries/');
  expect(body).toContain('/uk/vat-invoice-generator/');
  expect(body).toContain('/au/tax-invoice-generator/');
  expect(body).toContain('/de/vat-invoice-generator/');
  expect(body).toContain('/ch/vat-invoice-generator/');
  expect(body).toContain('/in/gst-invoice-generator/');
  expect(body).toContain('/ae/vat-invoice-generator/');
  expect(body).toContain('/tools/');
  expect(body).toContain('/resources/');
  expect(body).toContain('/disclaimer/');
});

test('calculator page exposes canonical, OG and structured data', async ({ page }) => {
  await page.goto('/calculators/hourly-rate-calculator/');

  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(canonical).toMatch(/\/calculators\/hourly-rate-calculator\/$/);

  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /Hourly Rate/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);

  const types = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((scripts) =>
      scripts.map((script) => JSON.parse(script.textContent ?? '{}')['@type']),
    );

  expect(types).toContain('WebApplication');
  expect(types).toContain('FAQPage');
  expect(types).toContain('BreadcrumbList');
});

test('the approved Google tags are present on every public page', async ({ page }) => {
  for (const route of [
    '/',
    '/calculators/hourly-rate-calculator/',
    '/generators/invoice-generator/',
  ]) {
    await page.goto(route);

    expect(await page.content()).toContain('GTM-NJMCB9BQ');
    await expect(
      page.locator('head > script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'),
    ).toHaveCount(1);
    await expect(page.locator('head > script[src*="googletagmanager.com/gtm.js"]')).toHaveCount(1);
  }
});

test('404 page is excluded from indexing and has no canonical', async ({ page }) => {
  await page.goto('/does-not-exist/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  // A canonical on an error page points crawlers at a URL that is not a page,
  // and `/404/` is a redirect. The error page relies on noindex alone.
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
});

test('every indexable route has a self-referential canonical', async ({ request }) => {
  for (const route of ROUTES) {
    const response = await request.get(route);
    expect(response.status(), `${route} should return 200`).toBe(200);

    const html = await response.text();
    const canonical = /<link\s+rel="canonical"\s+href="([^"]+)"/.exec(html)?.[1];
    expect(canonical, `${route} should declare a canonical`).toBeTruthy();
    expect(new URL(canonical as string).pathname, `${route} canonical should match the route`).toBe(
      route,
    );
  }
});

test('pages use trailing-slash URLs consistently', async ({ page, request }) => {
  const response = await request.get('/calculators', { maxRedirects: 0 });
  if (response.status() === 301 || response.status() === 308) {
    await page.goto('/calculators');
    expect(new URL(page.url()).pathname).toBe('/calculators/');
  }
});

/**
 * Google's general structured data guidelines require marked-up content to be
 * visible on the page. This catches FAQPage JSON-LD that drifts from the
 * rendered questions and answers (for example a JSON-LD block left behind after
 * the visible FAQ section was removed). Both `<details>` accordions and
 * `<dl>` question/answer lists are accepted.
 */
test('every FAQPage question and answer is visible on the page', async ({ request }) => {
  for (const route of ROUTES) {
    const html = await (await request.get(route)).text();
    const visibleText = html
      .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&#39;|&#x27;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ');

    const jsonLd = [
      ...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi),
    ].map((match) => JSON.parse(match[1] ?? '{}'));
    const questions = jsonLd
      .filter((block) => block['@type'] === 'FAQPage')
      .flatMap((block) => block.mainEntity ?? []);
    if (questions.length === 0) continue;

    for (const entry of questions) {
      expect(visibleText.includes(entry.name), `${route} shows FAQ question "${entry.name}"`).toBe(
        true,
      );
      expect(
        visibleText.includes(entry.acceptedAnswer.text.replace(/\s+/g, ' ').trim()),
        `${route} shows the marked-up answer for "${entry.name}"`,
      ).toBe(true);
    }
  }
});
