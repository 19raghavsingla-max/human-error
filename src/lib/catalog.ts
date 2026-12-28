import rawCatalog from '../data/catalog.json';
import {
  AVAILABLE_CHAPTER_NUMBERS,
  IS_PRIVATE_PREVIEW,
  IS_SEARCH_INDEXABLE,
  PUBLICATION_MODE,
  SITE_URL,
} from '../generated/publication-meta';
import { getChapterBody } from '../generated/chapter-content';
import type { BookCatalog, ChapterBody, ChapterMeta, PartMeta, ReferenceItem } from '../types/book';

export const BOOK_CATALOG: BookCatalog = rawCatalog as BookCatalog;

export {
  AVAILABLE_CHAPTER_NUMBERS,
  IS_PRIVATE_PREVIEW,
  IS_SEARCH_INDEXABLE,
  PUBLICATION_MODE,
  SITE_URL,
};

export function getPartByNumber(partNumber: number): PartMeta | null {
  return BOOK_CATALOG.parts.find((p) => p.number === partNumber) ?? null;
}

export function getChaptersForPart(partNumber: number): ChapterMeta[] {
  return BOOK_CATALOG.chapters.filter((c) => c.partNumber === partNumber);
}

export function getChapterMeta(chapterNumber: number): ChapterMeta | null {
  return BOOK_CATALOG.chapters.find((c) => c.number === chapterNumber) ?? null;
}

export function isChapterAvailable(chapterNumber: number): boolean {
  return AVAILABLE_CHAPTER_NUMBERS.has(chapterNumber);
}

export function getChapterContent(chapterNumber: number): ChapterBody | null {
  if (!isChapterAvailable(chapterNumber)) return null;
  return getChapterBody(chapterNumber);
}

export function getAdjacentChapters(chapterNumber: number): {
  prev: ChapterMeta | null;
  next: ChapterMeta | null;
} {
  return {
    prev: getChapterMeta(chapterNumber - 1),
    next: getChapterMeta(chapterNumber + 1),
  };
}

export function getReferencesForChapter(chapterNumber: number): ReferenceItem[] {
  return BOOK_CATALOG.references.filter((r) => r.chapter === chapterNumber);
}

export function formatRomanPart(partNumber: number): string {
  const map: Record<number, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI' };
  return map[partNumber] ?? String(partNumber);
}

export function getPartAccentVar(partNumber: number): string {
  const safe = Math.min(6, Math.max(1, Math.trunc(partNumber)));
  return `var(--part-accent-${safe})`;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function ensureBookJsonLd(): void {
  if (!IS_SEARCH_INDEXABLE || !SITE_URL) return;
  const id = 'human-error-book-ldjson';
  if (document.getElementById(id)) return;
  const script = document.createElement('script');
  script.id = id;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify([
    {
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: BOOK_CATALOG.title,
      author: { '@type': 'Person', name: BOOK_CATALOG.author },
      bookEdition: BOOK_CATALOG.edition,
      numberOfPages: BOOK_CATALOG.totalPages,
      inLanguage: 'en',
      genre: BOOK_CATALOG.subtitle,
      isAccessibleForFree: true,
      url: SITE_URL,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: BOOK_CATALOG.title,
      url: SITE_URL,
      inLanguage: 'en',
    },
  ]);
  document.head.appendChild(script);
}

export function setRobotsDirective(indexable: boolean): void {
  if (typeof document === 'undefined') return;
  upsertMeta(
    'name',
    'robots',
    indexable ? 'index, follow' : 'noindex, nofollow, noarchive, nosnippet',
  );
}

export function setDocumentTitle(
  title: string,
  description?: string,
  options?: { robotsIndexable?: boolean },
): void {
  if (typeof document === 'undefined') return;
  document.title = title;
  upsertMeta('property', 'og:title', title);
  upsertMeta('name', 'twitter:title', title);
  if (description) {
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:description', description);
    upsertMeta('name', 'twitter:description', description);
  }
  if (typeof options?.robotsIndexable === 'boolean') {
    setRobotsDirective(options.robotsIndexable && IS_SEARCH_INDEXABLE);
  } else {
    setRobotsDirective(IS_SEARCH_INDEXABLE);
  }
  if (SITE_URL && typeof window !== 'undefined') {
    const canonicalUrl = `${SITE_URL}${window.location.pathname}`;
    upsertCanonical(canonicalUrl);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', `${SITE_URL}/og-cover.jpg`);
    upsertMeta('name', 'twitter:image', `${SITE_URL}/og-cover.jpg`);
  }
  ensureBookJsonLd();
}
