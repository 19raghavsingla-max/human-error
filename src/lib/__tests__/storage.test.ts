import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PREFS,
  clearReadingProgress,
  loadBookmarks,
  loadReaderPrefs,
  loadReadingProgress,
  saveChapterScroll,
  saveReaderPrefs,
  toggleBookmark,
} from '../storage';

describe('storage utilities', () => {
  it('returns default reader preferences when localStorage is empty', () => {
    expect(loadReaderPrefs()).toEqual(DEFAULT_PREFS);
  });

  it('persists and sanitizes reader preferences', () => {
    saveReaderPrefs({ theme: 'paper', fontSize: 'xl', measure: 'wide' });
    expect(loadReaderPrefs()).toEqual({ theme: 'paper', fontSize: 'xl', measure: 'wide' });

    window.localStorage.setItem(
      'human-error:reader-prefs:v1',
      JSON.stringify({ theme: 'neon', fontSize: 'huge', measure: 'infinite' }),
    );
    expect(loadReaderPrefs()).toEqual(DEFAULT_PREFS);
  });

  it('handles corrupted JSON gracefully', () => {
    window.localStorage.setItem('human-error:reader-prefs:v1', '{bad-json');
    window.localStorage.setItem('human-error:bookmarks:v1', 'not-json');
    expect(loadReaderPrefs()).toEqual(DEFAULT_PREFS);
    expect(loadBookmarks()).toEqual([]);
  });

  it('clamps reading scroll ratio and marks chapters completed at >= 0.9', () => {
    const p1 = saveChapterScroll(3, 0.45);
    expect(p1.lastChapter).toBe(3);
    expect(p1.scrollRatios[3]).toBe(0.45);
    expect(p1.completedChapters).toEqual([]);

    const p2 = saveChapterScroll(3, 1.4);
    expect(p2.scrollRatios[3]).toBe(1);
    expect(p2.completedChapters).toEqual([3]);

    const p3 = saveChapterScroll(3, 0.2);
    expect(p3.scrollRatios[3]).toBe(1);

    const cleared = clearReadingProgress();
    expect(cleared.completedChapters).toEqual([]);
    expect(loadReadingProgress().updatedAt).toBe('');
  });

  it('toggles bookmarks immutably', () => {
    const added = toggleBookmark(14, 'Self-deception');
    expect(added).toHaveLength(1);
    expect(added[0].chapterNumber).toBe(14);
    expect(loadBookmarks()).toHaveLength(1);

    const removed = toggleBookmark(14);
    expect(removed).toHaveLength(0);
    expect(loadBookmarks()).toHaveLength(0);
  });
});
