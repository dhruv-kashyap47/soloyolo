import { expect, test, type Page } from '@playwright/test';

const GTM_URL = /googletagmanager\.com\/gtm\.js/;

/** Fulfil the container locally so the test proves the request without Google. */
async function fakeGtm(page: Page): Promise<void> {
  await page.route('https://www.googletagmanager.com/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: '/* test container */',
    }),
  );
}

test.describe('Google-managed consent', () => {
  test('ships no custom consent banner', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('#consent-banner')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Accept analytics' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Decline' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Cookie settings' })).toHaveCount(0);
  });

  test('loads GTM with consent denied until Google Privacy & messaging updates it', async ({
    page,
  }) => {
    await fakeGtm(page);
    const requests: string[] = [];
    page.on('request', (request) => {
      if (GTM_URL.test(request.url())) requests.push(request.url());
    });

    const loaded = page.waitForRequest((request) => GTM_URL.test(request.url()));
    await page.goto('/');
    await loaded;

    await expect(page.locator('script[src*="googletagmanager.com/gtm.js"]')).toHaveCount(1);
    const consent = await page.evaluate(() => {
      const dataLayer = (window as { dataLayer?: unknown[] }).dataLayer ?? [];
      return dataLayer.find(
        (entry): entry is [string, string, Record<string, string>] =>
          Array.isArray(entry) && entry[0] === 'consent' && entry[1] === 'default',
      )?.[2];
    });
    expect(consent).toMatchObject({
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    });
  });

  test('loads the AdSense publisher tag once, without a custom gate', async ({ page }) => {
    await page.goto('/calculators/hourly-rate-calculator/');
    await expect(
      page.locator('head > script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'),
    ).toHaveCount(1);
  });
});
