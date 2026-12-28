import { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowRight, Bookmark, Lock, Search, X } from 'lucide-react';
import {
  BOOK_CATALOG,
  IS_PRIVATE_PREVIEW,
  PUBLICATION_MODE,
  formatRomanPart,
  getChapterMeta,
  getPartAccentVar,
  isChapterAvailable,
  setDocumentTitle,
} from '../lib/catalog';
import { useReader } from '../context/ReaderContext';

export function ReadPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { progress, bookmarks } = useReader();

  const rawPart = searchParams.get('part');
  const selectedPart = rawPart && /^[1-6]$/.test(rawPart) ? Number(rawPart) : null;
  const query = searchParams.get('q') ?? '';
  const normalizedQuery = query.trim().toLowerCase();

  useEffect(() => {
    setDocumentTitle(
      'Read & Contents — HUMAN ERROR',
      `Browse all six parts and ${BOOK_CATALOG.totalChapters} chapters of HUMAN ERROR by Raghav Singla.`,
    );
  }, []);

  const updateFilter = (nextPart: number | null, nextQuery: string) => {
    const params = new URLSearchParams();
    if (nextPart !== null) params.set('part', String(nextPart));
    if (nextQuery.trim()) params.set('q', nextQuery);
    setSearchParams(params, { replace: true });
  };

  const filteredByPart = useMemo(() => {
    return BOOK_CATALOG.parts
      .filter((part) => selectedPart === null || part.number === selectedPart)
      .map((part) => {
        const chapters = BOOK_CATALOG.chapters.filter((ch) => {
          if (ch.partNumber !== part.number) return false;
          if (!normalizedQuery) return true;
          return (
            ch.title.toLowerCase().includes(normalizedQuery) ||
            String(ch.number).includes(normalizedQuery) ||
            `chapter ${ch.number}`.includes(normalizedQuery)
          );
        });
        return { part, chapters };
      })
      .filter((group) => group.chapters.length > 0);
  }, [selectedPart, normalizedQuery]);

  const totalMatches = filteredByPart.reduce((sum, g) => sum + g.chapters.length, 0);
  const completedCount = progress.completedChapters.length;
  const lastChapterMeta =
    progress.updatedAt !== '' ? getChapterMeta(progress.lastChapter) : null;

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-5 py-14 sm:px-8 md:py-20">
      <header className="space-y-4 border-b border-[var(--border-subtle)] pb-10">
        <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]">
          Contents &amp; Reader
        </p>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2 max-w-[60ch]">
            <h1 className="font-display text-4xl sm:text-6xl font-normal leading-[1.02] text-[var(--text-heading)]">
              All {BOOK_CATALOG.totalChapters} Chapters
            </h1>
            <p className="font-reading text-lg leading-relaxed text-[var(--text-secondary)]">
              Six parts, {BOOK_CATALOG.totalPages} print pages. Reading progress and bookmarks are
              stored solely in this browser.
            </p>
          </div>
          <div className="flex items-center gap-6 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-muted)] tabular-nums">
            <span>{completedCount} completed</span>
            <span>{bookmarks.length} saved</span>
          </div>
        </div>

        {IS_PRIVATE_PREVIEW ? (
          <div
            role="note"
            className="mt-4 flex items-start gap-3 rounded-[var(--radius-sm)] border border-[var(--accent-brass)]/35 bg-[var(--bg-surface)] px-4 py-3.5 max-w-[68ch]"
          >
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-brass)]" aria-hidden="true" />
            <p className="font-ui text-xs leading-relaxed text-[var(--text-secondary)]">
              <strong className="font-medium text-[var(--text-heading)]">
                {PUBLICATION_MODE.replace('_', ' ')} mode is active.
              </strong>{' '}
              Complete chapter titles, page references, and part introductions are available for
              editorial inspection. Chapter prose is intentionally excluded from this build until
              publication is approved by the author.
            </p>
          </div>
        ) : PUBLICATION_MODE === 'PUBLIC_EXCERPTS' ? (
          <div
            role="note"
            className="mt-4 flex items-start gap-3 rounded-[var(--radius-sm)] border border-[var(--accent-teal)]/40 bg-[var(--bg-surface)] px-4 py-3.5 max-w-[68ch]"
          >
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal-text)]" aria-hidden="true" />
            <p className="font-ui text-xs leading-relaxed text-[var(--text-secondary)]">
              <strong className="font-medium text-[var(--text-heading)]">
                Public Excerpts Edition.
              </strong>{' '}
              Chapters 1–3 are open to read in full right now. Chapters 4–115 remain withheld from
              the public bundle pending explicit author approval.
            </p>
          </div>
        ) : null}
      </header>

      {/* Resume & Bookmarks Strip */}
      {(lastChapterMeta || bookmarks.length > 0) && (
        <section
          aria-label="Reading continuity"
          className="grid grid-cols-1 gap-8 border-b border-[var(--border-subtle)] py-8 md:grid-cols-2"
        >
          {lastChapterMeta && (
            <div className="space-y-2">
              <p className="font-ui text-[11px] tracking-[0.16em] uppercase text-[var(--accent-brass)]">
                Continue Reading
              </p>
              <Link
                to={`/read/${lastChapterMeta.number}`}
                className="group inline-flex items-baseline gap-3 text-[var(--text-heading)] hover:text-[var(--accent-brass)] transition-colors"
              >
                <span className="font-ui text-xs tabular-nums text-[var(--text-muted)]">
                  Ch.&nbsp;{lastChapterMeta.number}
                </span>
                <span className="font-display text-2xl">{lastChapterMeta.title}</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 self-center transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          )}

          {bookmarks.length > 0 && (
            <div className="space-y-2">
              <p className="font-ui text-[11px] tracking-[0.16em] uppercase text-[var(--accent-teal-text)] flex items-center gap-1.5">
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Saved Bookmarks</span>
              </p>
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                {bookmarks.slice(0, 6).map((b) => {
                  const meta = getChapterMeta(b.chapterNumber);
                  if (!meta) return null;
                  return (
                    <li key={b.chapterNumber}>
                      <Link
                        to={`/read/${b.chapterNumber}`}
                        className="font-ui text-xs text-[var(--text-secondary)] hover:text-[var(--text-heading)] underline underline-offset-4 decoration-[var(--border-strong)]"
                      >
                        Ch.&nbsp;{meta.number}: {meta.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Search & Part Filters */}
      <div className="flex flex-col gap-5 border-b border-[var(--border-subtle)] py-6 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter by part" className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateFilter(null, query)}
            aria-pressed={selectedPart === null}
            className={`min-h-[38px] rounded-[var(--radius-sm)] border px-3.5 font-ui text-xs tracking-[0.12em] uppercase transition-colors ${
              selectedPart === null
                ? 'border-[var(--text-heading)] bg-[var(--text-heading)] text-[var(--he-obsidian-950)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-heading)]'
            }`}
          >
            All Parts
          </button>
          {BOOK_CATALOG.parts.map((part) => (
            <button
              key={part.number}
              type="button"
              onClick={() => updateFilter(part.number, query)}
              aria-pressed={selectedPart === part.number}
              className={`min-h-[38px] rounded-[var(--radius-sm)] border px-3.5 font-ui text-xs tracking-[0.12em] uppercase transition-colors ${
                selectedPart === part.number
                  ? 'border-[var(--accent-brass)] bg-[var(--accent-brass)]/15 text-[var(--text-heading)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-heading)]'
              }`}
            >
              Part {formatRomanPart(part.number)}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <label htmlFor="chapter-search" className="sr-only">
            Filter chapter titles
          </label>
          <input
            id="chapter-search"
            type="search"
            value={query}
            onChange={(e) => updateFilter(selectedPart, e.target.value)}
            placeholder="Filter titles or chapter #"
            className="min-h-[42px] w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-9 pr-9 font-ui text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-brass)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => updateFilter(selectedPart, '')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-heading)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Results Count */}
      <p className="pt-6 font-ui text-xs tracking-[0.12em] uppercase text-[var(--text-muted)] tabular-nums" aria-live="polite">
        Showing {totalMatches} of {BOOK_CATALOG.totalChapters} chapters
      </p>

      {/* Chapter Listing */}
      {filteredByPart.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <p className="font-display text-2xl text-[var(--text-heading)]">No chapters match that filter.</p>
          <button
            type="button"
            onClick={() => updateFilter(null, '')}
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] px-5 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-primary)] hover:border-[var(--accent-brass)]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-14 pt-8">
          {filteredByPart.map(({ part, chapters }) => (
            <section key={part.number} aria-labelledby={`part-list-${part.number}`}>
              <div className="flex flex-col gap-2 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-baseline sm:justify-between">
                <div className="flex items-baseline gap-3">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full self-center shrink-0"
                    style={{ backgroundColor: getPartAccentVar(part.number) }}
                  />
                  <h2
                    id={`part-list-${part.number}`}
                    className="font-display text-2xl sm:text-3xl font-normal text-[var(--text-heading)]"
                  >
                    <Link
                      to={`/part/${part.number}`}
                      className="hover:text-[var(--accent-brass)] transition-colors"
                    >
                      Part {formatRomanPart(part.number)} — {part.title}
                    </Link>
                  </h2>
                </div>
                <span className="font-ui text-[11px] tracking-[0.14em] uppercase text-[var(--text-muted)] tabular-nums">
                  p.&nbsp;{part.pageStart} · Ch.&nbsp;{part.chapterStart}–{part.chapterEnd}
                </span>
              </div>

              <ol className="divide-y divide-[var(--border-subtle)]/65">
                {chapters.map((chapter) => {
                  const available = isChapterAvailable(chapter.number);
                  const isDone = progress.completedChapters.includes(chapter.number);
                  return (
                    <li key={chapter.number}>
                      <Link
                        to={`/read/${chapter.number}`}
                        className="group grid grid-cols-[3rem_1fr_auto] items-baseline gap-3 py-3.5 transition-colors hover:bg-[var(--bg-surface)]/70 sm:px-2"
                      >
                        <span className="font-ui text-xs tabular-nums text-[var(--text-muted)]">
                          {String(chapter.number).padStart(3, '0')}
                        </span>
                        <span
                          className={`font-reading text-[17px] leading-snug transition-colors ${
                            isDone
                              ? 'text-[var(--text-secondary)]'
                              : 'text-[var(--text-primary)] group-hover:text-[var(--accent-brass)]'
                          }`}
                        >
                          {chapter.title}
                        </span>
                        <span className="flex items-center gap-3 font-ui text-[11px] tracking-[0.08em] uppercase text-[var(--text-muted)] tabular-nums">
                          {!available && (
                            <Lock
                              className="h-3 w-3 text-[var(--text-muted)]"
                              aria-label="Preview restricted"
                            />
                          )}
                          <span className="hidden sm:inline">{chapter.readingMinutes} min</span>
                          <span className="w-12 text-right">p.&nbsp;{chapter.pageStart}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
