import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  BookmarkEntry,
  FontSizePreset,
  MeasurePreset,
  ReaderPreferences,
  ReaderTheme,
  ReadingProgressRecord,
} from '../types/book';
import {
  clearReadingProgress,
  loadBookmarks,
  loadReaderPrefs,
  loadReadingProgress,
  saveChapterScroll,
  saveReaderPrefs,
  toggleBookmark as toggleStoredBookmark,
} from '../lib/storage';

interface ReaderContextValue {
  prefs: ReaderPreferences;
  progress: ReadingProgressRecord;
  bookmarks: BookmarkEntry[];
  setTheme: (theme: ReaderTheme) => void;
  setFontSize: (fontSize: FontSizePreset) => void;
  setMeasure: (measure: MeasurePreset) => void;
  recordProgress: (chapterNumber: number, ratio: number) => void;
  resetProgress: () => void;
  toggleBookmark: (chapterNumber: number, note?: string) => void;
  isBookmarked: (chapterNumber: number) => boolean;
}

const ReaderContext = createContext<ReaderContextValue | null>(null);

export function ReaderProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<ReaderPreferences>(() => loadReaderPrefs());
  const [progress, setProgress] = useState<ReadingProgressRecord>(() => loadReadingProgress());
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>(() => loadBookmarks());

  useEffect(() => {
    saveReaderPrefs(prefs);
  }, [prefs]);

  const setTheme = useCallback((theme: ReaderTheme) => {
    setPrefs((prev) => ({ ...prev, theme }));
  }, []);

  const setFontSize = useCallback((fontSize: FontSizePreset) => {
    setPrefs((prev) => ({ ...prev, fontSize }));
  }, []);

  const setMeasure = useCallback((measure: MeasurePreset) => {
    setPrefs((prev) => ({ ...prev, measure }));
  }, []);

  const recordProgress = useCallback((chapterNumber: number, ratio: number) => {
    const next = saveChapterScroll(chapterNumber, ratio);
    setProgress(next);
  }, []);

  const resetProgress = useCallback(() => {
    setProgress(clearReadingProgress());
  }, []);

  const toggleBookmark = useCallback((chapterNumber: number, note?: string) => {
    setBookmarks(toggleStoredBookmark(chapterNumber, note));
  }, []);

  const isBookmarked = useCallback(
    (chapterNumber: number) => bookmarks.some((b) => b.chapterNumber === chapterNumber),
    [bookmarks],
  );

  const value = useMemo<ReaderContextValue>(
    () => ({
      prefs,
      progress,
      bookmarks,
      setTheme,
      setFontSize,
      setMeasure,
      recordProgress,
      resetProgress,
      toggleBookmark,
      isBookmarked,
    }),
    [
      prefs,
      progress,
      bookmarks,
      setTheme,
      setFontSize,
      setMeasure,
      recordProgress,
      resetProgress,
      toggleBookmark,
      isBookmarked,
    ],
  );

  return <ReaderContext.Provider value={value}>{children}</ReaderContext.Provider>;
}

export function useReader(): ReaderContextValue {
  const ctx = useContext(ReaderContext);
  if (!ctx) {
    throw new Error('useReader must be used inside ReaderProvider');
  }
  return ctx;
}
