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

test.describe('HUMAN ERROR PUBLIC_EXCERPTS + 3D + Motion QA suite', () => {
  test('homepage renders 3D scene (or fallback), real passages, cover art, and zero console errors', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page).toHaveTitle(/HUMAN ERROR/);
    await expect(page.getByRole('heading', { level: 1, name: /Human\s*Error/i })).toBeVisible();

    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robotsMeta).toContain('index');

    // Allow lazy Three.js chunk to hydrate and render a frame
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'v2-home-hero-desktop.png'), fullPage: false });

    // Scroll down steadily so Motion whileInView reveals complete before fullPage capture
    for (let y = 0; y <= 3600; y += 600) {
      await page.evaluate((pos) => window.scrollTo(0, pos), y);
      await page.waitForTimeout(260);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);

    await assertNoHorizontalOverflow(page, 'home-desktop');
    await expect(page.getByRole('heading', { name: /From the Opening Chapters/i })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'v2-home-full-desktop.png'), fullPage: true });

    // Pause/Resume control if WebGL canvas mounted
    const pauseBtn = page.getByRole('button', { name: /pause 3d scene motion/i });
    if (await pauseBtn.isVisible().catch(() => false)) {
      await pauseBtn.click();
      await expect(page.getByRole('button', { name: /resume 3d scene motion/i })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await page.getByRole('button', { name: /resume 3d scene motion/i }).click();
    }

    // Verify all images loaded cleanly
    const imgState = await page.evaluate(() =>
      [...document.querySelectorAll('img')].map((img) => ({
        alt: img.alt,
        complete: img.complete,
        naturalWidth: img.naturalWidth,
      })),
    );
    expect(imgState.length).toBeGreaterThanOrEqual(1);
    for (const img of imgState) {
      expect(img.complete, `Image not loaded: ${img.alt}`).toBe(true);
      expect(img.naturalWidth, `Broken image width: ${img.alt}`).toBeGreaterThan(0);
    }

    // Reduced-motion fallback check: should display cover fallback instead of WebGL animation
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: /pause 3d scene motion/i })).toHaveCount(0);

    expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
  });

  test('robots.txt allows public pages and sitemap excludes unpublished chapters', async ({ request }) => {
    const robotsResp = await request.get('/robots.txt');
    expect(robotsResp.status()).toBe(200);
    const robotsText = await robotsResp.text();
    expect(robotsText).toContain('Allow: /');

    const sitemapResp = await request.get('/sitemap.xml');
    expect(sitemapResp.status()).toBe(200);
    const sitemapText = await sitemapResp.text();
    expect(sitemapText).not.toMatch(/\/read\/([4-9]|[1-9]\d|1\d\d)</);
  });

  test('public excerpts Ch. 1-3 are readable while Ch. 4+ are withheld with noindex', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    // Chapter 1 — OPEN EXCERPT
    await page.goto('/read/1', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'The Same Event, Two Different Worlds',
    );
    await expect(page.getByText(/Two people can leave the same moment/i)).toBeVisible();
    const ch1Robots = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(ch1Robots).toContain('index');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'v2-chapter1-open-obsidian.png'), fullPage: false });

    // Switch to Paper reading mode & Large size
    await page.getByRole('button', { name: /display settings/i }).click();
    await page.getByRole('button', { name: 'Paper', exact: true }).click();
    await page.getByRole('button', { name: 'Large', exact: true }).click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'v2-chapter1-open-paper.png'), fullPage: false });

    // Restore Obsidian
    await page.getByRole('button', { name: /display settings/i }).click();
    await page.getByRole('button', { name: 'Obsidian', exact: true }).click();
    await page.getByRole('button', { name: 'Default', exact: true }).click();
    await page.keyboard.press('Escape');

    // Keyboard navigation Ch. 1 -> Ch. 2
    await page.keyboard.press('ArrowRight');
    await expect(page).toHaveURL(/\/read\/2$/);
    await expect(page.getByText(/An explanation often begins with something small/i)).toBeVisible();

    // Browser back / forward
    await page.goBack();
    await expect(page).toHaveURL(/\/read\/1$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/read\/2$/);

    // Chapter 4 — WITHHELD & noindex
    await page.goto('/read/4', { waitUntil: 'networkidle' });
    await expect(page.getByText(/withheld from the public bundle/i)).toBeVisible();
    const ch4Robots = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(ch4Robots).toContain('noindex');

    // TOC drawer
    await page.getByRole('button', { name: /contents/i }).click();
    await expect(page.getByRole('dialog', { name: 'Table of contents' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Table of contents' })).toBeHidden();

    // Unknown route -> 404 noindex
    await page.goto('/nonexistent-page', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: /nothing rests at this address/i })).toBeVisible();
    const notFoundRobots = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(notFoundRobots).toContain('noindex');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('all six parts, about, author, references, support, and contact routes render cleanly', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/about', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: /examination of the observer/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'about-desktop');

    for (let part = 1; part <= 6; part += 1) {
      await page.goto(`/part/${part}`, { waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await assertNoHorizontalOverflow(page, `part-${part}-desktop`);
    }

    await page.goto('/read', { waitUntil: 'networkidle' });
    await expect(page.getByText(/showing 115 of 115 chapters/i)).toBeVisible();
    await expect(page.getByRole('note').getByText(/Public Excerpts Edition/i)).toBeVisible();

    await page.goto('/author', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: 'Raghav Singla' })).toBeVisible();

    await page.goto('/references', { waitUntil: 'networkidle' });
    expect(await page.locator('ol > li[id^="ref-"]').count()).toBe(7);

    await page.goto('/support', { waitUntil: 'networkidle' });
    await expect(page.getByText(/support links are not active yet/i)).toBeVisible();

    await page.goto('/contact?category=correction', { waitUntil: 'networkidle' });
    await page.getByLabel(/your name/i).fill('Test Reader');
    await page.getByLabel(/return email/i).fill('reader@example.com');
    await page.getByLabel(/chapter reference/i).fill('3');
    await page.getByLabel(/message/i).fill('Testing form validation and local draft flow.');
    await page.getByRole('button', { name: /prepare local draft/i }).click();
    await expect(page.getByText(/prepared draft \(local only\)/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('laptop, tablet, and mobile viewports render cleanly with zero horizontal overflow', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    for (const vp of [
      { label: 'laptop', width: 1280, height: 720 },
      { label: 'tablet', width: 768, height: 1024 },
      { label: 'mobile', width: 390, height: 844 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      await assertNoHorizontalOverflow(page, `home-${vp.label}`);
      if (vp.label === 'mobile' || vp.label === 'tablet') {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, `v2-home-${vp.label}.png`), fullPage: false });
      }
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    await expect(page.getByRole('dialog', { name: 'Site navigation' })).toBeVisible();
    await page.waitForTimeout(250);
    await page.keyboard.press('Escape');

    await page.goto('/read/1', { waitUntil: 'networkidle' });
    await assertNoHorizontalOverflow(page, 'chapter1-mobile');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'v2-chapter1-mobile.png'), fullPage: false });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
