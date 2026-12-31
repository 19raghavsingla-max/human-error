import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  BOOK_CATALOG,
  formatRomanPart,
  getChaptersForPart,
  getPartAccentVar,
  getPartByNumber,
  setDocumentTitle,
} from '../lib/catalog';
import { AstrolabeMotif } from '../components/AstrolabeMotif';
import { Reveal } from '../components/Reveal';
import { NotFoundPage } from './NotFoundPage';

export function PartPage() {
  const { partNumber: rawParam } = useParams();
  const parsed = rawParam && /^\d+$/.test(rawParam) ? Number(rawParam) : NaN;
  const part = getPartByNumber(parsed);

  useEffect(() => {
    if (!part) return;
    setDocumentTitle(
      `Part ${formatRomanPart(part.number)}: ${part.title} — HUMAN ERROR`,
      part.intro,
      {
        pageType: 'CollectionPage',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Contents', path: '/read' },
          { name: `Part ${formatRomanPart(part.number)}: ${part.title}`, path: `/part/${part.number}` },
        ],
      },
    );
  }, [part]);

  if (!part) {
    return <NotFoundPage />;
  }

  const chapters = getChaptersForPart(part.number);
  const accentVar = getPartAccentVar(part.number);
  const prevPart = getPartByNumber(part.number - 1);
  const nextPart = getPartByNumber(part.number + 1);
  const totalWords = chapters.reduce((acc, ch) => acc + ch.wordCount, 0);

  return (
    <div className="relative overflow-x-clip">
      <AstrolabeMotif className="pointer-events-none absolute -top-36 -right-52 h-[540px] w-[540px] opacity-28 hidden lg:block" />

      <div className="relative mx-auto max-w-[var(--container-max)] px-5 py-14 sm:px-8 md:py-20">
        <nav aria-label="Breadcrumb" className="mb-8">
          <ol className="flex items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-muted)]">
            <li>
              <Link to="/read" className="hover:text-[var(--text-heading)] transition-colors">
                Contents
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-[var(--text-secondary)]">Part {formatRomanPart(part.number)}</li>
          </ol>
        </nav>

        <header className="max-w-[66ch] space-y-5 border-b border-[var(--border-subtle)] pb-12">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: accentVar }}
            />
            <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--text-muted)] tabular-nums">
              Part {formatRomanPart(part.number)} of {formatRomanPart(BOOK_CATALOG.totalParts)} ·
              Chapters {part.chapterStart}–{part.chapterEnd} · p.&nbsp;{part.pageStart}
            </p>
          </div>
          <h1 className="font-display text-4xl sm:text-6xl font-normal leading-[1.03] text-[var(--text-heading)]">
            {part.title}
          </h1>
          <p className="font-reading text-xl leading-[1.74] text-[var(--text-primary)]">
            {part.intro}
          </p>
          <p className="font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-muted)] tabular-nums">
            {chapters.length} chapters · ~{totalWords.toLocaleString('en-US')} words
          </p>
        </header>

        <section aria-label={`Chapters in Part ${formatRomanPart(part.number)}`} className="py-12">
          <Reveal>
          <ol className="divide-y divide-[var(--border-subtle)]/75">
            {chapters.map((chapter) => (
                <li key={chapter.number}>
                  <Link
                    to={`/read/${chapter.number}`}
                    className="group grid grid-cols-[3.25rem_1fr_auto] items-baseline gap-4 py-4 transition-colors hover:bg-[var(--bg-surface)]/70 sm:px-3"
                  >
                    <span className="font-ui text-xs tabular-nums text-[var(--text-muted)]">
                      {String(chapter.number).padStart(3, '0')}
                    </span>
                    <span className="font-reading text-lg sm:text-[1.16rem] text-[var(--text-primary)] group-hover:text-[var(--accent-brass)] transition-colors">
                      {chapter.title}
                    </span>
                    <span className="flex items-center gap-3 font-ui text-[11px] tracking-[0.1em] uppercase text-[var(--text-muted)] tabular-nums">
                      <span className="hidden sm:inline">{chapter.readingMinutes} min</span>
                      <span className="w-12 text-right">p.&nbsp;{chapter.pageStart}</span>
                    </span>
                  </Link>
                </li>
            ))}
          </ol>
          </Reveal>
        </section>

        <nav
          aria-label="Adjacent parts"
          className="mt-8 grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] pt-8 sm:grid-cols-2"
        >
          <div>
            {prevPart ? (
              <Link
                to={`/part/${prevPart.number}`}
                className="group inline-flex flex-col gap-1 text-left"
              >
                <span className="inline-flex items-center gap-1.5 font-ui text-[11px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                  <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
                  <span>Previous Part</span>
                </span>
                <span className="font-display text-2xl text-[var(--text-heading)] group-hover:text-[var(--accent-brass)] transition-colors">
                  Part {formatRomanPart(prevPart.number)}: {prevPart.title}
                </span>
              </Link>
            ) : (
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>About the Book</span>
              </Link>
            )}
          </div>

          <div className="sm:text-right">
            {nextPart ? (
              <Link
                to={`/part/${nextPart.number}`}
                className="group inline-flex flex-col gap-1 sm:items-end"
              >
                <span className="inline-flex items-center gap-1.5 font-ui text-[11px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                  <span>Next Part</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
                <span className="font-display text-2xl text-[var(--text-heading)] group-hover:text-[var(--accent-brass)] transition-colors">
                  Part {formatRomanPart(nextPart.number)}: {nextPart.title}
                </span>
              </Link>
            ) : (
              <Link
                to="/references"
                className="inline-flex items-center gap-1.5 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
              >
                <span>Notes and References</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </nav>
      </div>
    </div>
  );
}
