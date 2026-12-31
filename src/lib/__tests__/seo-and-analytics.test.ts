import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOOK_CATALOG, getChapterMeta, getPartByNumber } from '../catalog';
import { applySeoMetadata } from '../seo';

describe('SEO structured data and international metadata', () => {
  afterEach(() => {
    document.head.innerHTML = '';
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('emits valid @graph JSON-LD with Book, Person, WebSite, WebPage, Chapter, and BreadcrumbList without invented fields', () => {
    const ch = getChapterMeta(1);
    const part = getPartByNumber(1);

    applySeoMetadata({
      title: 'Chapter 1: The Same Event, Two Different Worlds — HUMAN ERROR',
      description: 'Opening chapter of HUMAN ERROR by Raghav Singla.',
      catalog: BOOK_CATALOG,
      siteUrl: 'https://human-error.19raghavsingla.workers.dev',
      isGlobalIndexable: true,
      options: {
        ogType: 'article',
        pageType: 'WebPage',
        canonicalPath: '/read/1',
        chapter: ch,
        part,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Part I: The Stories We Live Inside', path: '/part/1' },
          { name: 'Ch. 1: The Same Event, Two Different Worlds', path: '/read/1' },
        ],
      },
    });

    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://human-error.19raghavsingla.workers.dev/read/1',
    );
    expect(document.querySelector('link[rel="alternate"][hreflang="en"]')?.getAttribute('href')).toBe(
      'https://human-error.19raghavsingla.workers.dev/read/1',
    );
    expect(
      document.querySelector('link[rel="alternate"][hreflang="x-default"]')?.getAttribute('href'),
    ).toBe('https://human-error.19raghavsingla.workers.dev/read/1');
    expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe(
      'https://human-error.19raghavsingla.workers.dev/og-cover.jpg',
    );
    expect(document.querySelector('meta[property="og:image:width"]')?.getAttribute('content')).toBe('1200');
    expect(document.querySelector('meta[property="og:image:height"]')?.getAttribute('content')).toBe('630');
    expect(document.querySelector('meta[property="og:type"]')?.getAttribute('content')).toBe('article');
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain(
      'max-image-preview:large',
    );

    const ldEl = document.getElementById('human-error-ldjson');
    expect(ldEl).not.toBeNull();
    const parsed = JSON.parse(ldEl!.textContent || '{}') as {
      '@graph': Array<Record<string, unknown>>;
    };
    const byType = new Map(parsed['@graph'].map((node) => [node['@type'], node]));
    expect(byType.has('WebSite')).toBe(true);
    expect(byType.has('Person')).toBe(true);
    expect(byType.has('Book')).toBe(true);
    expect(byType.has('WebPage')).toBe(true);
    expect(byType.has('Chapter')).toBe(true);
    expect(byType.has('BreadcrumbList')).toBe(true);

    const book = byType.get('Book')!;
    expect(book.isbn).toBeUndefined();
    expect(book.publisher).toBeUndefined();
    expect(book.datePublished).toBeUndefined();
    expect(book.aggregateRating).toBeUndefined();
    expect(book.review).toBeUndefined();
    expect(book.hasPart).toHaveLength(6);
  });

  it('removes canonical, hreflang, and JSON-LD on non-indexable pages', () => {
    applySeoMetadata({
      title: 'Home',
      catalog: BOOK_CATALOG,
      siteUrl: 'https://human-error.19raghavsingla.workers.dev',
      isGlobalIndexable: true,
      options: { canonicalPath: '/' },
    });
    expect(document.getElementById('human-error-ldjson')).not.toBeNull();

    applySeoMetadata({
      title: 'Page Not Found — HUMAN ERROR',
      catalog: BOOK_CATALOG,
      siteUrl: 'https://human-error.19raghavsingla.workers.dev',
      isGlobalIndexable: true,
      options: { robotsIndexable: false },
    });
    expect(document.getElementById('human-error-ldjson')).toBeNull();
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.querySelector('link[rel="alternate"][hreflang="en"]')).toBeNull();
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('noindex');
  });
});

describe('privacy-first analytics module', () => {
  afterEach(() => {
    document.head.innerHTML = '';
    localStorage.clear();
    delete window.gtag;
    delete window.dataLayer;
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('does not load third-party scripts when unconfigured', async () => {
    const { initAnalytics, resetAnalyticsForTests, trackEvent } = await import('../analytics');
    resetAnalyticsForTests();
    initAnalytics();
    trackEvent('book_preview_click', { location: 'hero', chapter: 1 });
    expect(document.getElementById('cf-web-analytics-beacon')).toBeNull();
    expect(document.getElementById('ga4-gtag-script')).toBeNull();
  });

  it('loads Cloudflare Web Analytics beacon only when valid token is set', async () => {
    vi.stubEnv('VITE_CF_WEB_ANALYTICS_TOKEN', '0123456789abcdef0123456789abcdef');
    const { initAnalytics, resetAnalyticsForTests } = await import('../analytics');
    resetAnalyticsForTests();
    initAnalytics();
    const script = document.getElementById('cf-web-analytics-beacon') as HTMLScriptElement | null;
    expect(script).not.toBeNull();
    expect(script?.src).toContain('static.cloudflareinsights.com/beacon.min.js');
  });

  it('gates GA4 strictly behind explicit stored consent', async () => {
    vi.stubEnv('VITE_GA4_MEASUREMENT_ID', 'G-TEST123456');
    const { initAnalytics, resetAnalyticsForTests, trackEvent } = await import('../analytics');
    resetAnalyticsForTests();
    initAnalytics();
    expect(document.getElementById('ga4-gtag-script')).toBeNull();

    localStorage.setItem('human-error:analytics-consent', 'granted');
    resetAnalyticsForTests();
    initAnalytics();
    expect(document.getElementById('ga4-gtag-script')).not.toBeNull();
    trackEvent('testimonials_view', { section: 'what_remains_with_the_reader' });
    expect(Array.isArray(window.dataLayer)).toBe(true);
    expect(window.dataLayer!.length).toBeGreaterThanOrEqual(3);
  });
});
