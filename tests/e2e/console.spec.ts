import { test, expect } from '@playwright/test';
import { ROUTES } from './routes';

for (const route of ROUTES) {
  test(`${route} loads without console or page errors`, async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (message) => {
      // Google's ad/anti-abuse frames emit report-only CSP notices in their own
      // context. Those are third-party diagnostics, not errors from this site.
      if (
        message.type() === 'error' &&
        !/\[Report Only\]|google\.com\/recaptcha/i.test(message.text())
      ) {
        consoleErrors.push(message.text());
      }
    });
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto(route, { waitUntil: 'networkidle' });

    expect(consoleErrors, `console errors on ${route}`).toEqual([]);
    expect(pageErrors, `page errors on ${route}`).toEqual([]);
  });
}
