import type {
  BookmarkEntry,
  FontSizePreset,
  MeasurePreset,
  ReaderPreferences,
  ReadingProgressRecord,
} from '../types/book';

const PREFS_KEY = 'human-error:reader-prefs:v1';
const PROGRESS_KEY = 'human-error:reading-progress:v1';
const BOOKMARKS_KEY = 'human-error:bookmarks:v1';

export const DEFAULT_PREFS: ReaderPreferences = {
  theme: 'obsidian',
  fontSize: 'md',
  measure: 'standard',
};

export const DEFAULT_PROGRESS: ReadingProgressRecord = {
  lastChapter: 1,
  scrollRatios: {},
  completedChapters: [],
  updatedAt: '',
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota exceeded or blocked — continue gracefully without failing render
  }
}

export function loadReaderPrefs(): ReaderPreferences {
  const stored = safeRead<Partial<ReaderPreferences>>(PREFS_KEY, {});
  return {
    theme: stored.theme === 'paper' ? 'paper' : 'obsidian',
    fontSize:
      stored.fontSize === 'sm' || stored.fontSize === 'lg' || stored.fontSize === 'xl'
        ? stored.fontSize
        : 'md',
    measure:
      stored.measure === 'compact' || stored.measure === 'wide' ? stored.measure : 'standard',
  };
}

export function saveReaderPrefs(prefs: ReaderPreferences): void {
  safeWrite(PREFS_KEY, prefs);
}

export function loadReadingProgress(): ReadingProgressRecord {
  const stored = safeRead<Partial<ReadingProgressRecord>>(PROGRESS_KEY, {});
  return {
    lastChapter: typeof stored.lastChapter === 'number' ? stored.lastChapter : 1,
    scrollRatios: stored.scrollRatios && typeof stored.scrollRatios === 'object' ? stored.scrollRatios : {},
    completedChapters: Array.isArray(stored.completedChapters) ? stored.completedChapters : [],
    updatedAt: typeof stored.updatedAt === 'string' ? stored.updatedAt : '',
  };
}

export function saveChapterScroll(chapterNumber: number, ratio: number): ReadingProgressRecord {
  const current = loadReadingProgress();
  const clamped = Math.max(0, Math.min(1, ratio));
  const completedSet = new Set(current.completedChapters);
  if (clamped >= 0.9) {
    completedSet.add(chapterNumber);
  }
  const next: ReadingProgressRecord = {
    lastChapter: chapterNumber,
    scrollRatios: {
      ...current.scrollRatios,
      [chapterNumber]: Math.max(current.scrollRatios[chapterNumber] ?? 0, Number(clamped.toFixed(3))),
    },
    completedChapters: [...completedSet].sort((a, b) => a - b),
    updatedAt: new Date().toISOString(),
  };
  safeWrite(PROGRESS_KEY, next);
  return next;
}

export function clearReadingProgress(): ReadingProgressRecord {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(PROGRESS_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return { ...DEFAULT_PROGRESS };
}

export function loadBookmarks(): BookmarkEntry[] {
  const raw = safeRead<unknown>(BOOKMARKS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is BookmarkEntry =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as BookmarkEntry).chapterNumber === 'number' &&
      typeof (item as BookmarkEntry).savedAt === 'string',
  );
}

export function toggleBookmark(chapterNumber: number, note?: string): BookmarkEntry[] {
  const current = loadBookmarks();
  const exists = current.some((b) => b.chapterNumber === chapterNumber);
  const next = exists
    ? current.filter((b) => b.chapterNumber !== chapterNumber)
    : [{ chapterNumber, note, savedAt: new Date().toISOString() }, ...current];
  safeWrite(BOOKMARKS_KEY, next);
  return next;
}

export const FONT_SIZE_MAP: Record<FontSizePreset, string> = {
  sm: '1rem',
  md: '1.125rem',
  lg: '1.25rem',
  xl: '1.375rem',
};

export const MEASURE_MAP: Record<MeasurePreset, string> = {
  compact: '56ch',
  standard: '65ch',
  wide: '74ch',
};
