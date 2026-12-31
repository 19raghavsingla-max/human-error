import rawCatalog from '../data/catalog.json';
import {
  AVAILABLE_CHAPTER_NUMBERS,
  IS_PRIVATE_PREVIEW,
  IS_SEARCH_INDEXABLE,
  PUBLICATION_MODE,
  SITE_URL,
} from '../generated/publication-meta';
import { getChapterBody } from '../generated/chapter-content';
import { applySeoMetadata, type PageSeoOptions } from './seo';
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

export function setRobotsDirective(indexable: boolean): void {
  if (typeof document === 'undefined') return;
  let el = document.querySelector('meta[name="robots"]');
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', 'robots');
    document.head.appendChild(el);
  }
  el.setAttribute(
    'content',
    indexable
      ? 'index, follow, max-image-preview:large, max-snippet:-1'
      : 'noindex, nofollow, noarchive, nosnippet',
  );
}

export function setDocumentTitle(
  title: string,
  description?: string,
  options?: PageSeoOptions,
): void {
  applySeoMetadata({
    title,
    description,
    catalog: BOOK_CATALOG,
    siteUrl: SITE_URL,
    isGlobalIndexable: IS_SEARCH_INDEXABLE,
    options,
  });
}
