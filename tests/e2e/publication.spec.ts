import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('test-results/screenshots');

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

function attachErrorListeners(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  return { consoleErrors, pageErrors };
}

async function assertNoHorizontalOverflow(page: Page, label: string) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    overflow.scrollWidth,
    `${label}: horizontal overflow detected (${overflow.scrollWidth} > ${overflow.clientWidth})`,
  ).toBeLessThanOrEqual(overflow.clientWidth + 1);
}

test.describe('HUMAN ERROR publication QA suite', () => {
  test('homepage loads cleanly, cover renders, zero console errors, screenshots captured', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page).toHaveTitle(/HUMAN ERROR/);
    await expect(page.getByRole('heading', { level: 1, name: /HUMAN ERROR/i })).toBeVisible();

    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robotsMeta).toContain('noindex');

    const imgState = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll('img')];
      return imgs.map((img) => ({
        alt: img.alt,
        complete: img.complete,
        naturalWidth: img.naturalWidth,
      }));
    });
    expect(imgState.length).toBeGreaterThanOrEqual(1);
    for (const img of imgState) {
      expect(img.complete, `Image not loaded: ${img.alt}`).toBe(true);
      expect(img.naturalWidth, `Broken image width: ${img.alt}`).toBeGreaterThan(0);
    }

    await assertNoHorizontalOverflow(page, 'home-desktop');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'home-desktop.png'), fullPage: true });

    // Reduced motion check
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const transitionDuration = await page.evaluate(() => {
      const el = document.querySelector('.reveal-section');
      return el ? getComputedStyle(el).transitionDuration : '0s';
    });
    expect(['0s', '0.01ms', '0.00001s']).toContain(transitionDuration);

    expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
  });

  test('robots.txt blocks indexing and sitemap has zero URLs in preview mode', async ({ request }) => {
    const robotsResp = await request.get('/robots.txt');
    expect(robotsResp.status()).toBe(200);
    const robotsText = await robotsResp.text();
    expect(robotsText).toContain('Disallow: /');

    const sitemapResp = await request.get('/sitemap.xml');
    expect(sitemapResp.status()).toBe(200);
    const sitemapText = await sitemapResp.text();
    expect(sitemapText).not.toContain('<loc>');
  });

  test('navigation, all six part routes, about, author, references, support, and contact work', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/about', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: /examination of the observer/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'about-desktop');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'about-desktop.png'), fullPage: true });

    for (let part = 1; part <= 6; part += 1) {
      await page.goto(`/part/${part}`, { waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await assertNoHorizontalOverflow(page, `part-${part}-desktop`);
    }
    await page.goto('/part/1', { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'part1-desktop.png'), fullPage: false });

    await page.goto('/author', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: 'Raghav Singla' })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'author-desktop');

    await page.goto('/references', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: /notes and references/i })).toBeVisible();
    const refItems = await page.locator('ol > li[id^="ref-"]').count();
    expect(refItems).toBe(7);
    await assertNoHorizontalOverflow(page, 'references-desktop');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'references-desktop.png'), fullPage: false });

    await page.goto('/support', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: /keep the reading open/i })).toBeVisible();
    await expect(page.getByText(/support links are not active yet/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'support-desktop');

    await page.goto('/contact?category=correction', { waitUntil: 'networkidle' });
    await page.getByLabel(/your name/i).fill('Test Reader');
    await page.getByLabel(/return email/i).fill('reader@example.com');
    await page.getByLabel(/chapter reference/i).fill('14');
    await page.getByLabel(/message/i).fill('Checking form validation and local draft preparation.');
    await page.getByRole('button', { name: /prepare local draft/i }).click();
    await expect(page.getByText(/prepared draft \(local only\)/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'contact-desktop');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'contact-desktop.png'), fullPage: false });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('contents, chapter reader controls, bookmarking, and keyboard navigation work', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/read', { waitUntil: 'networkidle' });
    await expect(page.getByText(/showing 115 of 115 chapters/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'read-desktop.png'), fullPage: false });

    await page.getByRole('button', { name: 'Part III' }).click();
    await expect(page.getByText(/showing 16 of 115 chapters/i)).toBeVisible();

    await page.goto('/read/1', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'The Same Event, Two Different Worlds',
    );
    await assertNoHorizontalOverflow(page, 'chapter-1-desktop');

    // Bookmark toggle persists
    await page.getByRole('button', { name: 'Bookmark this chapter' }).click();
    await expect(page.getByRole('button', { name: 'Remove bookmark' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Display settings: Obsidian vs Paper
    await page.getByRole('button', { name: /display settings/i }).click();
    await page.getByRole('button', { name: 'Large', exact: true }).click();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'chapter-obsidian-desktop.png'), fullPage: false });
    await page.getByRole('button', { name: 'Paper', exact: true }).click();
    await page.keyboard.press('Escape');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'chapter-paper-desktop.png'), fullPage: false });

    // Switch back to Obsidian
    await page.getByRole('button', { name: /display settings/i }).click();
    await page.getByRole('button', { name: 'Obsidian', exact: true }).click();
    await page.getByRole('button', { name: 'Default', exact: true }).click();
    await page.keyboard.press('Escape');

    // Keyboard navigation Right arrow -> Ch. 2
    await page.keyboard.press('ArrowRight');
    await expect(page).toHaveURL(/\/read\/2$/);

    // TOC drawer opens and closes with Escape
    await page.getByRole('button', { name: /contents/i }).click();
    await expect(page.getByRole('dialog', { name: 'Table of contents' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Table of contents' })).toBeHidden();

    // Unknown route shows clean 404
    await page.goto('/nonexistent-page', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: /nothing rests at this address/i })).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('tablet and mobile viewports have no horizontal overflow and clean drawer UX', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    // Tablet
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await assertNoHorizontalOverflow(page, 'home-tablet');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'home-tablet.png'), fullPage: false });

    // Mobile
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await assertNoHorizontalOverflow(page, 'home-mobile');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'home-mobile.png'), fullPage: false });

    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    await expect(page.getByRole('dialog', { name: 'Site navigation' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-drawer.png'), fullPage: false });
    await page.keyboard.press('Escape');

    await page.goto('/read/3', { waitUntil: 'networkidle' });
    await assertNoHorizontalOverflow(page, 'chapter-mobile');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'chapter-mobile.png'), fullPage: false });

    await page.goto('/read', { waitUntil: 'networkidle' });
    await assertNoHorizontalOverflow(page, 'read-mobile');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
