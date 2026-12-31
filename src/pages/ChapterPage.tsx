import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ExternalLink,
  List,
  Moon,
  Share2,
  Sun,
  Type,
  X,
} from 'lucide-react';
import { EASE_EDITORIAL, TRANSITION_DRAWER } from '../lib/motion';
import { trackEvent } from '../lib/analytics';
import {
  BOOK_CATALOG,
  formatRomanPart,
  getAdjacentChapters,
  getChapterContent,
  getChapterMeta,
  getPartAccentVar,
  getPartByNumber,
  getReferencesForChapter,
  setDocumentTitle,
} from '../lib/catalog';
import { FONT_SIZE_MAP, MEASURE_MAP } from '../lib/storage';
import { renderRichParagraph } from '../lib/prose';
import { useReader } from '../context/ReaderContext';
import type { FontSizePreset, MeasurePreset } from '../types/book';
import { NotFoundPage } from './NotFoundPage';

const FONT_SIZE_OPTIONS: { value: FontSizePreset; label: string }[] = [
  { value: 'sm', label: 'Small' },
  { value: 'md', label: 'Default' },
  { value: 'lg', label: 'Large' },
  { value: 'xl', label: 'X-Large' },
];

const MEASURE_OPTIONS: { value: MeasurePreset; label: string }[] = [
  { value: 'compact', label: 'Compact' },
  { value: 'standard', label: 'Standard' },
  { value: 'wide', label: 'Wide' },
];

export function ChapterPage() {
  const { chapterNumber: rawParam } = useParams();
  const navigate = useNavigate();
  const parsed = rawParam && /^\d+$/.test(rawParam) ? Number(rawParam) : NaN;
  const chapter = getChapterMeta(parsed);
  const part = chapter ? getPartByNumber(chapter.partNumber) : null;
  const body = chapter ? getChapterContent(chapter.number) : null;
  const { prev, next } = chapter ? getAdjacentChapters(chapter.number) : { prev: null, next: null };
  const refs = chapter ? getReferencesForChapter(chapter.number) : [];

  const {
    prefs,
    progress,
    setTheme,
    setFontSize,
    setMeasure,
    recordProgress,
    toggleBookmark,
    isBookmarked,
  } = useReader();

  const [tocOpen, setTocOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [scrollRatio, setScrollRatio] = useState(0);

  const tocTriggerRef = useRef<HTMLButtonElement>(null);
  const tocCloseRef = useRef<HTMLButtonElement>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);
  const settingsPanelRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const lastSavedRef = useRef<number>(0);

  const bookmarked = chapter ? isBookmarked(chapter.number) : false;

  useEffect(() => {
    if (!chapter) return;
    const excerptLead = body?.paragraphs[0]
      ? body.paragraphs[0].replace(/\[\^\d+\]|\*/g, '').slice(0, 150)
      : '';
    const desc = excerptLead
      ? `${excerptLead}${excerptLead.length >= 150 ? '…' : ''} — Chapter ${chapter.number} of HUMAN ERROR by ${BOOK_CATALOG.author}.`
      : part
        ? `Part ${formatRomanPart(part.number)} — ${part.title}. ${BOOK_CATALOG.title} by ${BOOK_CATALOG.author}.`
        : undefined;
    setDocumentTitle(
      `Chapter ${chapter.number}: ${chapter.title} — HUMAN ERROR`,
      desc,
      {
        robotsIndexable: Boolean(body),
        ogType: 'article',
        pageType: 'WebPage',
        chapter,
        part,
        breadcrumbs: part
          ? [
              { name: 'Home', path: '/' },
              { name: `Part ${formatRomanPart(part.number)}: ${part.title}`, path: `/part/${part.number}` },
              { name: `Ch. ${chapter.number}: ${chapter.title}`, path: `/read/${chapter.number}` },
            ]
          : undefined,
      },
    );
    if (body) {
      trackEvent('chapter_read_start', { chapter: chapter.number, part: chapter.partNumber });
    }
  }, [chapter, part, body]);

  async function handleShareChapter() {
    if (!chapter || typeof window === 'undefined') return;
    const shareUrl = window.location.href;
    const shareTitle = `Chapter ${chapter.number}: ${chapter.title} — HUMAN ERROR`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: `${shareTitle} by ${BOOK_CATALOG.author}`,
          url: shareUrl,
        });
        trackEvent('chapter_share', { chapter: chapter.number, method: 'web_share' });
        return;
      } catch {
        // User cancelled or share sheet failed; fall through silently.
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      trackEvent('chapter_share', { chapter: chapter.number, method: 'clipboard' });
      window.setTimeout(() => setShareCopied(false), 2400);
    } catch {
      // Clipboard unavailable in restricted browser context.
    }
  }

  // Reset UI drawers and scroll position ratio when switching chapters
  useEffect(() => {
    setTocOpen(false);
    setSettingsOpen(false);
    setScrollRatio(0);
    lastSavedRef.current = 0;
  }, [parsed]);

  // Track scroll progress smoothly and persist throttled ratios locally
  useEffect(() => {
    if (!chapter || !body) return;
    const onScroll = () => {
      const el = articleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight * 0.65);
      const passed = Math.max(0, -rect.top + window.innerHeight * 0.25);
      const ratio = Math.min(1, passed / totalScrollable);
      setScrollRatio(ratio);

      const now = Date.now();
      if (now - lastSavedRef.current > 600 || ratio >= 0.92) {
        lastSavedRef.current = now;
        recordProgress(chapter.number, ratio);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [chapter, body, recordProgress]);

  // Close TOC drawer on Escape & restore focus
  useEffect(() => {
    if (!tocOpen) return;
    tocCloseRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setTocOpen(false);
        tocTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [tocOpen]);

  // Close typography popover on Escape or outside click
  useEffect(() => {
    if (!settingsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSettingsOpen(false);
        settingsTriggerRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        settingsPanelRef.current &&
        !settingsPanelRef.current.contains(target) &&
        settingsTriggerRef.current &&
        !settingsTriggerRef.current.contains(target)
      ) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, [settingsOpen]);

  // Keyboard chapter navigation (ArrowLeft / ArrowRight)
  const handleChapterKey = useCallback(
    (event: KeyboardEvent) => {
      if (tocOpen || settingsOpen) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'ArrowLeft' && prev) {
        event.preventDefault();
        navigate(`/read/${prev.number}`);
      } else if (event.key === 'ArrowRight' && next) {
        event.preventDefault();
        navigate(`/read/${next.number}`);
      }
    },
    [tocOpen, settingsOpen, prev, next, navigate],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleChapterKey);
    return () => window.removeEventListener('keydown', handleChapterKey);
  }, [handleChapterKey]);

  const chaptersByPart = useMemo(
    () =>
      BOOK_CATALOG.parts.map((p) => ({
        part: p,
        chapters: BOOK_CATALOG.chapters.filter((c) => c.partNumber === p.number),
      })),
    [],
  );

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'paper') {
      root.setAttribute('data-reader-theme', 'paper');
    } else {
      root.removeAttribute('data-reader-theme');
    }
    return () => {
      root.removeAttribute('data-reader-theme');
    };
  }, [prefs.theme]);

  if (!chapter || !part) {
    return <NotFoundPage />;
  }

  const themeAttr = prefs.theme === 'paper' ? 'paper' : undefined;
  const accentVar = getPartAccentVar(part.number);
  const readingStyle = {
    fontSize: FONT_SIZE_MAP[prefs.fontSize],
    maxWidth: MEASURE_MAP[prefs.measure],
  };

  return (
    <div
      data-reader-theme={themeAttr}
      className="relative min-h-[82vh] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Reading Progress Bar */}
      {body && (
        <div
          aria-hidden="true"
          className="fixed top-16 left-0 right-0 z-20 h-[2px] bg-transparent pointer-events-none"
        >
          <div
            className="h-full origin-left bg-[var(--accent-crimson)]"
            style={{ transform: `scaleX(${scrollRatio})` }}
          />
        </div>
      )}

      {/* Minimal Reader Toolbar */}
      <div className="sticky top-16 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95">
        <div className="mx-auto flex h-12 max-w-[var(--container-max)] items-center justify-between gap-2 px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              ref={tocTriggerRef}
              type="button"
              onClick={() => setTocOpen(true)}
              aria-expanded={tocOpen}
              aria-controls="chapter-toc-drawer"
              className="inline-flex min-h-[36px] items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3 font-ui text-xs tracking-[0.1em] uppercase text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-heading)] transition-colors shrink-0"
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Contents</span>
            </button>

            <Link
              to={`/part/${part.number}`}
              className="truncate font-ui text-xs tracking-[0.1em] uppercase text-[var(--text-muted)] hover:text-[var(--text-heading)] transition-colors"
            >
              Part {formatRomanPart(part.number)} · Ch.&nbsp;{chapter.number}
            </Link>
          </div>

          <div className="relative flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleShareChapter}
              aria-label={shareCopied ? 'Chapter link copied' : 'Share this chapter'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors"
            >
              {shareCopied ? (
                <Check className="h-4 w-4 text-[var(--accent-teal-text)]" aria-hidden="true" />
              ) : (
                <Share2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleBookmark(chapter.number)}
              aria-pressed={bookmarked}
              aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark this chapter'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] border transition-colors ${
                bookmarked
                  ? 'border-[var(--accent-brass)] text-[var(--accent-brass)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
              }`}
            >
              <Bookmark className="h-4 w-4" fill={bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>

            <button
              ref={settingsTriggerRef}
              type="button"
              onClick={() => setSettingsOpen((o) => !o)}
              aria-expanded={settingsOpen}
              aria-controls="reader-typography-popover"
              aria-label="Display settings: typography and theme"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3 font-ui text-xs tracking-[0.1em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors"
            >
              <Type className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Display</span>
            </button>

            {/* Typography & Theme Popover */}
            {settingsOpen && (
              <div
                ref={settingsPanelRef}
                id="reader-typography-popover"
                role="dialog"
                aria-label="Reading display preferences"
                className="absolute right-0 top-11 z-40 w-[min(90vw,18.5rem)] rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-[0_20px_50px_rgba(0,0,0,0.45)] space-y-5"
              >
                <fieldset className="space-y-2">
                  <legend className="font-ui text-[11px] tracking-[0.14em] uppercase text-[var(--text-muted)]">
                    Surface
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTheme('obsidian')}
                      aria-pressed={prefs.theme === 'obsidian'}
                      className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[var(--radius-sm)] border font-ui text-xs ${
                        prefs.theme === 'obsidian'
                          ? 'border-[var(--accent-brass)] text-[var(--text-heading)] bg-[var(--bg-canvas)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Obsidian</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme('paper')}
                      aria-pressed={prefs.theme === 'paper'}
                      className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[var(--radius-sm)] border font-ui text-xs ${
                        prefs.theme === 'paper'
                          ? 'border-[var(--accent-brass)] text-[var(--text-heading)] bg-[var(--bg-canvas)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Paper</span>
                    </button>
                  </div>
                </fieldset>

                <fieldset className="space-y-2">
                  <legend className="font-ui text-[11px] tracking-[0.14em] uppercase text-[var(--text-muted)]">
                    Text size
                  </legend>
                  <div className="grid grid-cols-4 gap-1.5">
                    {FONT_SIZE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFontSize(opt.value)}
                        aria-pressed={prefs.fontSize === opt.value}
                        className={`min-h-[38px] rounded-[var(--radius-sm)] border font-ui text-[11px] ${
                          prefs.fontSize === opt.value
                            ? 'border-[var(--accent-brass)] text-[var(--text-heading)] bg-[var(--bg-canvas)]'
                            : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="space-y-2">
                  <legend className="font-ui text-[11px] tracking-[0.14em] uppercase text-[var(--text-muted)]">
                    Line width
                  </legend>
                  <div className="grid grid-cols-3 gap-1.5">
                    {MEASURE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setMeasure(opt.value)}
                        aria-pressed={prefs.measure === opt.value}
                        className={`min-h-[38px] rounded-[var(--radius-sm)] border font-ui text-[11px] ${
                          prefs.measure === opt.value
                            ? 'border-[var(--accent-brass)] text-[var(--text-heading)] bg-[var(--bg-canvas)]'
                            : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Chapter Column */}
      <article ref={articleRef} className="mx-auto max-w-[var(--container-max)] px-5 py-14 sm:px-8 md:py-20">
        <header className="mx-auto space-y-5 text-left" style={{ maxWidth: MEASURE_MAP[prefs.measure] }}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-ui text-xs tracking-[0.16em] uppercase text-[var(--text-muted)] tabular-nums">
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: accentVar }}
              />
              <span>Part {formatRomanPart(part.number)}</span>
            </span>
            <span>Chapter {chapter.number}</span>
            <span>p.&nbsp;{chapter.pageStart}</span>
            <span>{chapter.readingMinutes} min read</span>
          </div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE_EDITORIAL }}
            className="font-display text-4xl sm:text-5xl font-normal leading-[1.06] text-[var(--text-heading)]"
          >
            {chapter.title}
          </motion.h1>

          <div
            aria-hidden="true"
            className="h-px w-16"
            style={{ backgroundColor: accentVar }}
          />
        </header>

        {body ? (
          <>
            <div
              className="reading-prose mx-auto mt-12 font-reading text-[var(--text-primary)]"
              style={readingStyle}
            >
              {body.paragraphs.map((paragraph, index) => (
                <p key={index}>{renderRichParagraph(paragraph, index)}</p>
              ))}
            </div>

            {refs.length > 0 && (
              <aside
                aria-labelledby="chapter-refs-heading"
                className="mx-auto mt-14 border-t border-[var(--border-subtle)] pt-8 space-y-4"
                style={{ maxWidth: MEASURE_MAP[prefs.measure] }}
              >
                <h2
                  id="chapter-refs-heading"
                  className="font-ui text-xs tracking-[0.18em] uppercase text-[var(--accent-brass)]"
                >
                  Notes &amp; Citations in this Chapter
                </h2>
                <ol className="space-y-4">
                  {refs.map((ref) => (
                    <li
                      key={ref.number}
                      className="font-reading text-[15px] leading-relaxed text-[var(--text-secondary)]"
                    >
                      <span className="font-ui text-xs text-[var(--text-muted)] mr-2 tabular-nums">
                        [{ref.number}]
                      </span>
                      <span>{ref.citation}</span>{' '}
                      {ref.verifiedUrl && (
                        <a
                          href={ref.verifiedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-ui text-xs text-[var(--accent-teal-text)] underline underline-offset-4 hover:text-[var(--text-heading)]"
                        >
                          <span>Source</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}{' '}
                      <Link
                        to={`/references#ref-${ref.number}`}
                        className="font-ui text-xs text-[var(--text-muted)] hover:text-[var(--text-heading)] ml-2"
                      >
                        Full note
                      </Link>
                    </li>
                  ))}
                </ol>
              </aside>
            )}
          </>
        ) : (
          <section
            aria-labelledby="chapter-unavailable-heading"
            className="mx-auto mt-12 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-10 sm:px-9 space-y-4"
            style={{ maxWidth: MEASURE_MAP[prefs.measure] }}
          >
            <h2
              id="chapter-unavailable-heading"
              className="font-display text-3xl font-normal text-[var(--text-heading)]"
            >
              Chapter text unavailable in this build.
            </h2>
            <p className="font-reading text-base leading-[1.74] text-[var(--text-secondary)]">
              Rebuild with <code className="font-ui text-xs">npm run build</code> (FULL_PUBLICATION
              mode) to bundle all 115 chapters.
            </p>
          </section>
        )}

        {/* Previous / Next Chapter Navigation */}
        <nav
          aria-label="Chapter navigation"
          className="mx-auto mt-16 grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] pt-8 sm:grid-cols-2"
          style={{ maxWidth: MEASURE_MAP[prefs.measure] }}
        >
          <div>
            {prev && (
              <Link
                to={`/read/${prev.number}`}
                className="group inline-flex flex-col gap-1 text-left"
              >
                <span className="inline-flex items-center gap-1.5 font-ui text-[11px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                  <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
                  <span>Previous · Ch.&nbsp;{prev.number}</span>
                </span>
                <span className="font-display text-xl sm:text-2xl text-[var(--text-heading)] group-hover:text-[var(--accent-brass)] transition-colors">
                  {prev.title}
                </span>
              </Link>
            )}
          </div>

          <div className="sm:text-right">
            {next ? (
              <Link
                to={`/read/${next.number}`}
                className="group inline-flex flex-col gap-1 sm:items-end"
              >
                <span className="inline-flex items-center gap-1.5 font-ui text-[11px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                  <span>Next · Ch.&nbsp;{next.number}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
                <span className="font-display text-xl sm:text-2xl text-[var(--text-heading)] group-hover:text-[var(--accent-brass)] transition-colors">
                  {next.title}
                </span>
              </Link>
            ) : (
              <Link
                to="/references"
                className="inline-flex items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--accent-brass)] hover:text-[var(--text-heading)]"
              >
                <span>Proceed to Notes &amp; References</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </nav>

        <p
          className="mx-auto mt-8 hidden sm:block font-ui text-[11px] tracking-[0.1em] uppercase text-[var(--text-muted)]"
          style={{ maxWidth: MEASURE_MAP[prefs.measure] }}
        >
          Tip: Use Left / Right arrow keys to move between chapters.
        </p>
      </article>

      {/* Slide-out Table of Contents Drawer */}
      <AnimatePresence>
      {tocOpen && (
        <div
          id="chapter-toc-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Table of contents"
          className="fixed inset-0 z-50"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            aria-hidden="true"
            className="absolute inset-0 bg-[var(--bg-scrim)]"
            onClick={() => {
              setTocOpen(false);
              tocTriggerRef.current?.focus();
            }}
          />
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={TRANSITION_DRAWER}
            className="absolute inset-y-0 left-0 flex w-[min(90vw,24rem)] flex-col border-r border-[var(--border-strong)] bg-[var(--bg-surface)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <p className="font-display text-lg tracking-[0.14em] uppercase text-[var(--text-heading)]" translate="no">
                  Contents
                </p>
                <p className="font-ui text-[11px] tracking-[0.12em] uppercase text-[var(--text-muted)] tabular-nums">
                  {progress.completedChapters.length} / {BOOK_CATALOG.totalChapters} completed
                </p>
              </div>
              <button
                ref={tocCloseRef}
                type="button"
                onClick={() => {
                  setTocOpen(false);
                  tocTriggerRef.current?.focus();
                }}
                aria-label="Close table of contents"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Book chapters" className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 space-y-6">
              {chaptersByPart.map(({ part: p, chapters }) => (
                <div key={p.number} className="space-y-2">
                  <Link
                    to={`/part/${p.number}`}
                    className="block font-ui text-[11px] tracking-[0.16em] uppercase text-[var(--accent-brass)] hover:text-[var(--text-heading)]"
                  >
                    Part {formatRomanPart(p.number)} — {p.title}
                  </Link>
                  <ol className="space-y-0.5">
                    {chapters.map((ch) => {
                      const active = ch.number === chapter.number;
                      const done = progress.completedChapters.includes(ch.number);
                      return (
                        <li key={ch.number}>
                          <Link
                            to={`/read/${ch.number}`}
                            aria-current={active ? 'page' : undefined}
                            className={`flex items-baseline gap-2.5 rounded-[var(--radius-sm)] px-2 py-2 text-sm transition-colors ${
                              active
                                ? 'bg-[var(--bg-surface-hover)] text-[var(--text-heading)] font-medium'
                                : done
                                  ? 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)]/60 hover:text-[var(--text-primary)]'
                                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]/60 hover:text-[var(--text-heading)]'
                            }`}
                          >
                            <span className="w-7 shrink-0 font-ui text-[11px] tabular-nums text-[var(--text-muted)]">
                              {String(ch.number).padStart(3, '0')}
                            </span>
                            <span className="font-reading leading-snug">{ch.title}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ))}
            </nav>
          </motion.div>
        </div>
      )}
      </AnimatePresence>
    </div>
  );
}
