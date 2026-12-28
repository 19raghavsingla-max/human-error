export type PublicationMode = 'PRIVATE_PREVIEW' | 'PUBLIC_EXCERPTS' | 'FULL_PUBLICATION';

export interface PartMeta {
  number: number;
  title: string;
  pageStart: number;
  chapterStart: number;
  chapterEnd: number;
  intro: string;
}

export interface ChapterMeta {
  number: number;
  partNumber: number;
  title: string;
  pageStart: number;
  wordCount: number;
  readingMinutes: number;
}

export interface ChapterBody {
  paragraphs: string[];
  wordCount: number;
  readingMinutes: number;
}

export interface ReferenceItem {
  number: number;
  chapter: number;
  topic: string;
  citation: string;
  year: number;
  authors: string;
  workTitle: string;
  venue: string;
  verifiedUrl: string | null;
}

export interface BookCatalog {
  title: string;
  subtitle: string;
  author: string;
  edition: string;
  copyright: string;
  printSpec: string;
  totalPages: number;
  totalParts: number;
  totalChapters: number;
  totalWords: number;
  epigraph: string;
  backCoverDescription: string[];
  noteBeforeReading: string[];
  parts: PartMeta[];
  chapters: ChapterMeta[];
  references: ReferenceItem[];
  aboutAuthor: string;
}

export type ReaderTheme = 'obsidian' | 'paper';
export type FontSizePreset = 'sm' | 'md' | 'lg' | 'xl';
export type MeasurePreset = 'compact' | 'standard' | 'wide';

export interface ReaderPreferences {
  theme: ReaderTheme;
  fontSize: FontSizePreset;
  measure: MeasurePreset;
}

export interface ReadingProgressRecord {
  lastChapter: number;
  scrollRatios: Record<number, number>;
  completedChapters: number[];
  updatedAt: string;
}

export interface BookmarkEntry {
  chapterNumber: number;
  note?: string;
  savedAt: string;
}

export type ReviewCategory =
  | 'General Review'
  | 'Thoughtful Criticism'
  | 'Favourite Chapter'
  | 'Correction / Typographical Error'
  | 'Other';

/** Publicly displayed review — strictly excludes private submitter email addresses. */
export interface ApprovedReview {
  id: string;
  readerName: string;
  title?: string;
  rating?: number;
  category: ReviewCategory;
  chapter?: number;
  message: string;
  approvedAt: string;
}
