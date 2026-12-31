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

test.describe('HUMAN ERROR FULL_PUBLICATION final transformation QA', () => {
  test('vertical overlapping 3D hero, no unwanted caption, no Support/Contact links, zero errors', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page).toHaveTitle(/HUMAN ERROR/);
    await expect(page.getByRole('heading', { level: 1, name: /HUMAN ERROR/i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Read the Book' })).toHaveAttribute('href', '/read/1');
    await expect(page.getByRole('link', { name: 'Explore the Ideas' })).toHaveAttribute('href', '/about');

    // Confirm unwanted caption is completely gone
    await expect(page.getByText(/Interactive Study/i)).toHaveCount(0);
    await expect(page.getByText(/The Fractured Reality ·/i)).toHaveCount(0);

    // Confirm Support & Contact links are completely gone
    await expect(page.locator('a[href="/support"], a[href="/contact"]')).toHaveCount(0);
    await expect(page.getByText(/Private Preview/i)).toHaveCount(0);
    await expect(page.getByText(/Public Excerpts/i)).toHaveCount(0);
    await expect(page.getByText(/Resume Chapter/i)).toHaveCount(0);

    // Confirm robots allows indexing
    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robotsMeta).toContain('index, follow');

    // Let 3D scene hydrate and capture above-the-fold hero screenshot
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'v3-home-hero-desktop.png'), fullPage: false });

    // Scroll through sections for Motion whileInView reveals
    for (let y = 0; y <= 4000; y += 650) {
      await page.evaluate((pos) => window.scrollTo(0, pos), y);
      await page.waitForTimeout(240);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await assertNoHorizontalOverflow(page, 'home-desktop');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'v3-home-full-desktop.png'), fullPage: true });

    // Pause / Resume 3D control
    const pauseBtn = page.getByRole('button', { name: /pause 3d scene motion/i });
    if (await pauseBtn.isVisible().catch(() => false)) {
      await pauseBtn.click();
      await expect(page.getByRole('button', { name: /resume 3d scene motion/i })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await page.getByRole('button', { name: /resume 3d scene motion/i }).click();
    }

    // Reduced-motion fallback check
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: /pause 3d scene motion/i })).toHaveCount(0);

    expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
  });

  test('robots.txt allows public crawling and disallows /api/', async ({ request }) => {
    const robotsResp = await request.get('/robots.txt');
    expect(robotsResp.status()).toBe(200);
    const robotsText = await robotsResp.text();
    expect(robotsText).toContain('Allow: /');
    expect(robotsText).toContain('Disallow: /api/');
  });

  test('Reader Reviews page works and /support + /contact redirect cleanly to /reviews', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/support', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/reviews$/);

    await page.goto('/contact', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/reviews$/);

    await expect(page.getByRole('heading', { level: 1, name: /reader reviews/i })).toBeVisible();
    await expect(page.getByText(/no published reviews yet/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'v3-reviews-desktop.png'), fullPage: true });

    // Validation check
    await page.getByRole('button', { name: /submit review/i }).click();
    expect(await page.getByRole('alert').count()).toBeGreaterThanOrEqual(2);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('ALL 115 chapters and all 6 parts are publicly accessible with real prose and unique titles', async ({ page }) => {
    test.setTimeout(120000);
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    for (let part = 1; part <= 6; part += 1) {
      await page.goto(`/part/${part}`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }

    const seenTitles = new Set<string>();
    for (let ch = 1; ch <= 115; ch += 1) {
      await page.goto(`/read/${ch}`, { waitUntil: 'domcontentloaded' });
      const h1 = page.getByRole('heading', { level: 1 });
      await expect(h1).toBeVisible();
      const titleText = (await page.title()).trim();
      expect(titleText, `Duplicate or missing title at chapter ${ch}`).not.toBe('');
      seenTitles.add(titleText);

      const proseCount = await page.locator('.reading-prose p').count();
      expect(proseCount, `Chapter ${ch} missing rendered prose`).toBeGreaterThan(0);

      const bodyText = await page.locator('article').innerText();
      expect(bodyText, `Chapter ${ch} shows withheld message`).not.toContain('withheld from the public bundle');
      expect(bodyText, `Chapter ${ch} shows unavailable message`).not.toContain('Chapter text unavailable');

      const robotsMeta = await page.locator('meta[name="robots"]').getAttribute('content');
      expect(robotsMeta, `Chapter ${ch} accidentally marked noindex`).toContain('index, follow');
    }
    expect(seenTitles.size).toBe(115);

    // Screenshot Chapter 115 (final chapter!)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'v3-chapter115-desktop.png'), fullPage: false });

    // Unknown route -> 404 noindex
    await page.goto('/nonexistent-route', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1, name: /nothing rests at this address/i })).toBeVisible();
    expect(await page.locator('meta[name="robots"]').getAttribute('content')).toContain('noindex');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('tablet and mobile viewports render cleanly with zero horizontal overflow', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await assertNoHorizontalOverflow(page, 'home-tablet');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'v3-home-tablet.png'), fullPage: false });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await assertNoHorizontalOverflow(page, 'home-mobile');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'v3-home-mobile.png'), fullPage: false });

    await page.goto('/reviews', { waitUntil: 'networkidle' });
    await assertNoHorizontalOverflow(page, 'reviews-mobile');

    await page.goto('/read/1', { waitUntil: 'networkidle' });
    await assertNoHorizontalOverflow(page, 'chapter1-mobile');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('reader testimonials section renders accurately across desktop, tablet, and mobile', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const viewports = [
      { label: 'desktop', width: 1440, height: 900 },
      { label: 'tablet', width: 768, height: 1024 },
      { label: 'mobile', width: 390, height: 844 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/', { waitUntil: 'networkidle' });

      const section = page.getByRole('region', { name: 'WHAT REMAINS WITH THE READER' });
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(700);

      await expect(section.getByRole('heading', { level: 2, name: 'WHAT REMAINS WITH THE READER' })).toBeVisible();
      await expect(section.getByText('Real words. Real perspectives. A book that leaves an impression.')).toBeVisible();
      await expect(section.locator('article')).toHaveCount(3);

      for (const item of [
        { id: 'shurjal-panat', name: 'SHURJAL PANAT', quote: 'CRAZY BOOK BY RAGHAV SINGLA.. LOVED IT!' },
        { id: 'priyanshu', name: 'PRIYANSHU', quote: 'NICE IDEOLOGY' },
        { id: 'arnav-arora', name: 'ARNAV ARORA', quote: 'CONGRATS!! AMAZING BOOK' },
      ]) {
        await expect(section.getByText(item.name, { exact: true })).toBeVisible();
        await expect(section.getByText(`\u201C${item.quote}\u201D`, { exact: true })).toBeVisible();
        const stars = section.getByTestId(`testimonial-stars-${item.id}`).locator('svg');
        await expect(stars).toHaveCount(5);
      }

      await assertNoHorizontalOverflow(page, `testimonials-${vp.label}`);
      await section.screenshot({ path: path.join(SCREENSHOT_DIR, `testimonials-${vp.label}.png`) });
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
