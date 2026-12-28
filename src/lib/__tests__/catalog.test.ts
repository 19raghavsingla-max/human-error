import { describe, expect, it } from 'vitest';
import {
  BOOK_CATALOG,
  IS_PRIVATE_PREVIEW,
  formatRomanPart,
  getAdjacentChapters,
  getChapterContent,
  getChapterMeta,
  getChaptersForPart,
  getPartAccentVar,
  getPartByNumber,
  getReferencesForChapter,
} from '../catalog';

describe('catalog invariants', () => {
  it('contains exact manuscript structure: 6 parts, 115 chapters, 7 references', () => {
    expect(BOOK_CATALOG.parts).toHaveLength(6);
    expect(BOOK_CATALOG.chapters).toHaveLength(115);
    expect(BOOK_CATALOG.references).toHaveLength(7);
    expect(BOOK_CATALOG.parts.every((p) => p.intro.trim().length > 40)).toBe(true);
    expect(BOOK_CATALOG.parts.every((p) => !p.intro.endsWith('what') && !p.intro.endsWith('the'))).toBe(true);
  });

  it('resolves parts, chapters, adjacent navigation, and references', () => {
    expect(getPartByNumber(1)?.title).toBe('The Stories We Live Inside');
    expect(getPartByNumber(99)).toBeNull();
    expect(getChaptersForPart(6)).toHaveLength(10);
    expect(getChapterMeta(1)?.number).toBe(1);
    expect(getChapterMeta(116)).toBeNull();
    expect(getAdjacentChapters(1).prev).toBeNull();
    expect(getAdjacentChapters(1).next?.number).toBe(2);
    expect(getAdjacentChapters(115).next).toBeNull();
    expect(getReferencesForChapter(3).length).toBeGreaterThanOrEqual(1);
    expect(formatRomanPart(4)).toBe('IV');
    expect(getPartAccentVar(99)).toBe('var(--part-accent-6)');
  });

  it('withholds unpublished prose in PRIVATE_PREVIEW mode', () => {
    if (IS_PRIVATE_PREVIEW) {
      expect(getChapterContent(1)).toBeNull();
      expect(getChapterContent(115)).toBeNull();
    }
  });
});
