import { test, expect } from '@playwright/test';

test('homepage loads with the primary call to action', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Business tools for independent work',
  );
  await expect(page.getByRole('link', { name: /find your rate/i }).first()).toBeVisible();

  await page
    .getByRole('link', { name: /find your rate/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/calculators\/hourly-rate-calculator\/$/);
});

test('the hero explains who the tools are for and how to use them', async ({ page }) => {
  await page.goto('/');

  const lede = page.locator('.hero-lede');
  await expect(lede).toContainText('freelancers');
  await expect(lede).toContainText('small businesses');
  await expect(lede).toContainText('on desktop or mobile');
  await expect(lede).toContainText('no account');
  await expect(lede).toContainText('right in your browser');

  // The removed meta lines must not creep back into the section headings.
  await expect(page.locator('.section-note')).toHaveCount(0);
});

test('the hero demo runs with no manual ad boxes', async ({ page }) => {
  await page.goto('/');

  // The interactive mock is hidden on phones by design; the tools take its
  // place above the fold. Desktop and tablet keep the live proof.
  const wide = (page.viewportSize()?.width ?? 1280) >= 1100;

  if (wide) {
    await expect(page.locator('.demo-rate')).toBeVisible();
    await expect(page.locator('.demo-rate [data-roll="rate"]')).toContainText('$76.67');
    await expect(page.getByRole('button', { name: 'Pause motion' })).toBeVisible();
  } else {
    await expect(page.locator('.demo-rate')).toBeHidden();
  }

  // Advertising is auto-only: no reserved slots, labels or placeholder space.
  await expect(page.locator('[data-slot], .ad-slot, .ad-band, .ad-rail')).toHaveCount(0);
  await expect(
    page.locator('head > script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'),
  ).toHaveCount(1);
});

test('the compact desk logs an hour and keeps it after a reload', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() =>
    ((window as unknown as { __soloyoloEvents?: { name: string }[] }).__soloyoloEvents ?? []).some(
      (event) => event.name === 'today_ready',
    ),
  );

  await expect(page.locator('.chip-timer')).toBeVisible();
  await page.getByRole('button', { name: '+1h, add one billable hour' }).click();
  await expect(page.locator('.progress-ring')).toHaveAttribute(
    'aria-label',
    /1 of 25 billable hours/,
  );

  await page.reload();
  await page.waitForFunction(() =>
    ((window as unknown as { __soloyoloEvents?: { name: string }[] }).__soloyoloEvents ?? []).some(
      (event) => event.name === 'today_ready',
    ),
  );
  await expect(page.locator('.progress-ring')).toHaveAttribute(
    'aria-label',
    /1 of 25 billable hours/,
  );
});

test('the region choice persists from the compact desk', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() =>
    ((window as unknown as { __soloyoloEvents?: { name: string }[] }).__soloyoloEvents ?? []).some(
      (event) => event.name === 'today_ready',
    ),
  );

  await page.selectOption('.region-field select', 'IN');
  await expect(page.locator('.region-field select')).toHaveValue('IN');

  await page.reload();
  await page.waitForFunction(() =>
    ((window as unknown as { __soloyoloEvents?: { name: string }[] }).__soloyoloEvents ?? []).some(
      (event) => event.name === 'today_ready',
    ),
  );
  await expect(page.locator('.region-field select')).toHaveValue('IN');
});

test('the compact desk timer starts and stops', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() =>
    ((window as unknown as { __soloyoloEvents?: { name: string }[] }).__soloyoloEvents ?? []).some(
      (event) => event.name === 'today_ready',
    ),
  );

  await page.locator('.chip-timer').click();
  await expect(page.locator('.chip-timer')).toContainText('Stop');
  await page.locator('.chip-timer').click();
  await expect(page.locator('.chip-timer')).toContainText('Start timer');
});

test('the command palette opens from the header on every page', async ({ page }) => {
  await page.goto('/calculators/hourly-rate-calculator/');
  // The header shows one search trigger per breakpoint; click the visible one.
  await page.locator('[data-open-palette]:visible').first().click();

  const dialog = page.locator('[role="dialog"][aria-label="Command palette"]');
  await expect(dialog).toBeVisible();
  await expect(page.getByPlaceholder(/Type a tool name/)).toBeFocused();
  await page.getByPlaceholder(/Type a tool name/).fill('break');
  await expect(page.locator('#palette-results li').first()).toContainText('Break-even');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('the palette search is fuzzy and multi-word', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Control+K');

  const input = page.getByPlaceholder(/Type a tool name/);
  await expect(input).toBeFocused();

  // Typos still find the tool.
  await input.fill('hrr');
  await expect(page.locator('#palette-results li').first()).toContainText('Hourly Rate');

  // Multi-word queries match whole phrases people actually type.
  await input.fill('new invoice');
  await expect(page.locator('#palette-results li').first()).toContainText('New Invoice');

  // Saved clients are searchable entries.
  await page.evaluate(() =>
    localStorage.setItem('soloyolo-clients', JSON.stringify([{ id: '1', name: 'Bright Coffee' }])),
  );
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+K');
  await expect(page.getByPlaceholder(/Type a tool name/)).toBeFocused();
  await page.getByPlaceholder(/Type a tool name/).fill('bright');
  await expect(page.locator('#palette-results li').first()).toContainText('Invoice Bright Coffee');

  await page.keyboard.press('Escape');
});

test('the palette traps focus and returns it to the trigger', async ({ page, browserName }) => {
  await page.goto('/');
  const trigger = page.locator('[data-open-palette]:visible').first();
  await trigger.click();

  const dialog = page.locator('[role="dialog"][aria-label="Command palette"]');
  await expect(dialog).toBeVisible();
  await expect(page.locator('#palette-results')).toBeVisible();
  await expect(page.getByPlaceholder(/Type a tool name/)).toBeFocused();

  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Tab');
    const inside = await page.evaluate(() =>
      Boolean(document.activeElement?.closest('[role="dialog"]')),
    );
    expect(inside, `focus escaped the palette after ${i + 1} tabs`).toBe(true);
  }

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  // WebKit (iOS Safari) refuses programmatic focus on buttons, so focus can
  // only be handed back to the trigger where the engine allows it. The
  // palette always attempts the hand-back; Chromium proves it here.
  if (browserName === 'chromium') await expect(trigger).toBeFocused();
});

test('pinned tools rise to the top of the palette and persist', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Control+K');
  const input = page.getByPlaceholder(/Type a tool name/);
  await expect(input).toBeFocused();

  await input.fill('break-even');
  await expect(page.locator('#palette-results li[role="option"]').first()).toContainText(
    'Break-even',
  );
  await page.getByRole('button', { name: /pin/i }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Pinned Break-even' })).toHaveCount(1);

  await input.fill('');
  await expect(page.locator('#palette-results li[role="option"]').first()).toContainText(
    'Break-even',
  );

  await page.reload();
  await page.keyboard.press('Control+K');
  await expect(page.locator('#palette-results li[role="option"]').first()).toContainText(
    'Break-even',
  );
});

test('quick actions are searchable and run from the palette', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() =>
    ((window as unknown as { __soloyoloEvents?: { name: string }[] }).__soloyoloEvents ?? []).some(
      (event) => event.name === 'today_ready',
    ),
  );
  await page.keyboard.press('Control+K');
  await page.getByPlaceholder(/Type a tool name/).fill('start timer');
  await expect(page.locator('#palette-results li[role="option"]').first()).toContainText(
    'Start timer',
  );
  await page.keyboard.press('Enter');
  await expect(page.locator('.chip-timer')).toContainText('Stop');
});

test('the add client action opens the collapsed client form and focuses it', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() =>
    ((window as unknown as { __soloyoloEvents?: { name: string }[] }).__soloyoloEvents ?? []).some(
      (event) => event.name === 'today_ready',
    ),
  );

  // The compact desk keeps the client form inside a collapsed <details>;
  // the action must open it, or the focus lands on nothing at all.
  await expect(page.locator('.desk-more')).not.toHaveAttribute('open');

  await page.keyboard.press('Control+K');
  await page.getByPlaceholder(/Type a tool name/).fill('add client');
  await page.keyboard.press('Enter');

  await expect(page.locator('.desk-more')).toHaveAttribute('open');
  await expect(page.getByLabel('Client name')).toBeVisible();
  await expect(page.getByLabel('Client name')).toBeFocused();
});

test('no custom consent banner blocks the tools on a phone', async ({ browser }) => {
  const ctx = await browser.newContext({
    viewport: { width: 375, height: 800 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await ctx.newPage();

  await page.goto('/');
  await expect(page.locator('#consent-banner')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Accept analytics' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cookie settings' })).toHaveCount(0);
  await expect(page.locator('head > script[src*="adsbygoogle.js"]')).toHaveCount(1);
  await ctx.close();
});

test('tool pages have no reserved ad boxes or empty rail space', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/calculators/hourly-rate-calculator/');

  await expect(page.locator('[data-slot], .ad-slot, .ad-rail')).toHaveCount(0);
  await expect(
    page.locator('head > script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'),
  ).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Common mistakes' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'One workflow, five tools' })).toBeVisible();
});

test('the home directory lists all twelve tools in two clear groups', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const layout = await page.evaluate(() => {
    const directory = document.querySelector<HTMLElement>('.tool-directory');
    if (!directory) throw new Error('tool directory missing');
    const groups = Array.from(directory.querySelectorAll<HTMLElement>('.tool-group')).map(
      (group) => {
        const list = group.querySelector<HTMLElement>('.tool-list');
        if (!list) throw new Error('tool list missing');
        return {
          title: group.querySelector('h3')?.textContent?.trim() ?? '',
          tools: group.querySelectorAll('.tool-link').length,
          width: Math.round(group.getBoundingClientRect().width),
          toolColumns: getComputedStyle(list).gridTemplateColumns.split(' ').length,
        };
      },
    );
    return {
      directoryColumns: getComputedStyle(directory).gridTemplateColumns.split(' ').length,
      groups,
      toolCount: document.querySelectorAll('.tool-link').length,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
    };
  });

  // Two full-width groups with matching two-column tool grids, so the eight
  // calculators and four generators read as evenly weighted halves.
  expect(layout.directoryColumns).toBe(1);
  expect(layout.groups).toHaveLength(2);
  expect(layout.groups[0]?.tools).toBe(8);
  expect(layout.groups[1]?.tools).toBe(4);
  expect(layout.groups.every((group) => group.toolColumns === 2)).toBe(true);
  expect(layout.groups[0]?.width).toBe(layout.groups[1]?.width);
  expect(layout.toolCount).toBe(12);
  expect(layout.overflowX).toBe(false);
});

test('homepage links only to pages that exist', async ({ page }) => {
  await page.goto('/');

  const hrefs = await page
    .locator('a[href^="/"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));

  const unique = [...new Set(hrefs)];
  for (const href of unique) {
    const response = await page.request.get(href);
    expect(response.status(), `expected ${href} to resolve`).toBeLessThan(400);
  }
});

test('calculator index lists the live calculators', async ({ page }) => {
  await page.goto('/calculators/');

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Business calculators');
  await expect(page.getByRole('link', { name: /hourly rate calculator/i }).first()).toBeVisible();
  await expect(
    page.getByRole('link', { name: /freelance rate calculator/i }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: /project profit calculator/i }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: /markup vs margin calculator/i }).first(),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /payment fee calculator/i }).first()).toBeVisible();
  await expect(
    page.getByRole('link', { name: /vat \/ gst \/ sales tax calculator/i }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: /retainer pricing calculator/i }).first(),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /break-even calculator/i }).first()).toBeVisible();
});

test('the calculator hub carries no manual ad boxes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/calculators/');

  await expect(page.locator('[data-slot], .ad-slot, .ad-band')).toHaveCount(0);
});
