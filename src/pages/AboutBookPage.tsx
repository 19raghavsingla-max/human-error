import { useEffect } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { BOOK_CATALOG, formatRomanPart, getPartAccentVar, setDocumentTitle } from '../lib/catalog';
import { trackEvent } from '../lib/analytics';
import { Reveal } from '../components/Reveal';

const CORE_INQUIRIES = [
  { label: 'Perception & Memory', part: 1 },
  { label: 'Identity & Belief', part: 1 },
  { label: 'Ambition & Freedom', part: 2 },
  { label: 'Power & Perspective', part: 3 },
  { label: 'Relationships & Responsibility', part: 4 },
  { label: 'Collective Belief', part: 5 },
  { label: 'Time & Meaning', part: 6 },
] as const;

export function AboutBookPage() {
  useEffect(() => {
    setDocumentTitle(
      'About the Book — HUMAN ERROR',
      'What HUMAN ERROR examines, its six-part progression, and the complete Note Before Reading by Raghav Singla.',
      {
        ogType: 'book',
        pageType: 'AboutPage',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'About the Book', path: '/about' },
        ],
      },
    );
    trackEvent('book_info_view', { location: 'about_page' });
  }, []);

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-5 py-14 sm:px-8 md:py-20">
      <header className="max-w-[66ch] space-y-5 border-b border-[var(--border-subtle)] pb-12">
        <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]">
          About the Book
        </p>
        <h1 className="font-display text-4xl sm:text-6xl font-normal leading-[1.02] text-[var(--text-heading)]">
          An examination of the observer
        </h1>
        <p className="font-reading text-xl leading-relaxed text-[var(--text-secondary)]">
          {BOOK_CATALOG.backCoverDescription[0]}
        </p>
      </header>

      {/* Edition Metadata Strip */}
      <dl className="grid grid-cols-2 gap-6 border-b border-[var(--border-subtle)] py-8 sm:grid-cols-4">
        <div>
          <dt className="font-ui text-[11px] tracking-[0.16em] uppercase text-[var(--text-muted)]">Structure</dt>
          <dd className="mt-1 font-display text-2xl text-[var(--text-heading)] tabular-nums">
            6 Parts · {BOOK_CATALOG.totalChapters} Chapters
          </dd>
        </div>
        <div>
          <dt className="font-ui text-[11px] tracking-[0.16em] uppercase text-[var(--text-muted)]">Print Edition</dt>
          <dd className="mt-1 font-display text-2xl text-[var(--text-heading)] tabular-nums">
            {BOOK_CATALOG.totalPages} Pages
          </dd>
        </div>
        <div>
          <dt className="font-ui text-[11px] tracking-[0.16em] uppercase text-[var(--text-muted)]">Trim Format</dt>
          <dd className="mt-1 font-display text-2xl text-[var(--text-heading)]">6 × 9 in</dd>
        </div>
        <div>
          <dt className="font-ui text-[11px] tracking-[0.16em] uppercase text-[var(--text-muted)]">Genre</dt>
          <dd className="mt-1 font-display text-2xl text-[var(--text-heading)]">Philosophical</dd>
        </div>
      </dl>

      {/* Core Inquiries (verbatim themes from A Note Before Reading) */}
      <nav aria-label="Core philosophical themes" className="border-b border-[var(--border-subtle)] py-7">
        <ul className="flex flex-wrap items-center gap-2.5">
          {CORE_INQUIRIES.map((theme) => (
            <li key={theme.label}>
              <Link
                to={`/part/${theme.part}`}
                className="inline-flex min-h-[36px] items-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3.5 font-ui text-[11px] tracking-[0.12em] uppercase text-[var(--text-secondary)] hover:border-[var(--accent-brass)] hover:text-[var(--text-heading)] transition-colors"
              >
                {theme.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Complete A Note Before Reading */}
      <section aria-labelledby="preface-heading" className="py-16 md:py-22 border-b border-[var(--border-subtle)]">
        <Reveal>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-2">
            <h2 id="preface-heading" className="font-display text-3xl sm:text-4xl font-normal text-[var(--text-heading)]">
              A Note Before Reading
            </h2>
            <p className="font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-muted)]">
              Interior Manuscript · p.&nbsp;4
            </p>
          </div>
          <div className="lg:col-span-8 space-y-5 font-reading text-lg sm:text-[1.18rem] leading-[1.78] text-[var(--text-primary)] max-w-[62ch]">
            {BOOK_CATALOG.noteBeforeReading.map((paragraph, idx) => (
              <p
                key={idx}
                className={idx === BOOK_CATALOG.noteBeforeReading.length - 1 ? 'italic text-[var(--accent-brass)] pt-2' : ''}
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>
        </Reveal>
      </section>

      {/* Six-Part Progression */}
      <section aria-labelledby="progression-heading" className="py-16 md:py-22">
        <Reveal>
          <div className="space-y-3 pb-10">
            <h2 id="progression-heading" className="font-display text-3xl sm:text-4xl font-normal text-[var(--text-heading)]">
              The Six-Part Progression
            </h2>
            <p className="font-reading text-base sm:text-lg text-[var(--text-secondary)] max-w-[58ch]">
              Each movement widens the frame—from private interpretation, to ambition and time, to society and power, and finally back to the person asking the questions.
            </p>
          </div>
        </Reveal>

        <ol className="relative space-y-10 border-l border-[var(--border-subtle)] pl-6 sm:pl-10">
          {BOOK_CATALOG.parts.map((part) => (
            <li key={part.number} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[29px] sm:-left-[45px] top-2.5 h-2.5 w-2.5 rounded-full border border-[var(--bg-canvas)]"
                style={{ backgroundColor: getPartAccentVar(part.number) }}
              />
              <div className="space-y-2 max-w-[64ch]">
                <p className="font-ui text-xs tracking-[0.16em] uppercase text-[var(--text-muted)] tabular-nums">
                  Part {formatRomanPart(part.number)} · Chapters {part.chapterStart}–{part.chapterEnd} · p.&nbsp;{part.pageStart}
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-normal text-[var(--text-heading)]">
                  <Link
                    to={`/part/${part.number}`}
                    className="hover:text-[var(--accent-brass)] transition-colors"
                  >
                    {part.title}
                  </Link>
                </h3>
                <p className="font-reading text-[16.5px] leading-[1.72] text-[var(--text-secondary)]">
                  {part.intro}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-14 pt-8 border-t border-[var(--border-subtle)] flex flex-wrap gap-6">
          <Link
            to="/read"
            className="inline-flex min-h-[48px] items-center gap-2.5 rounded-[var(--radius-sm)] bg-[var(--he-ivory-200)] px-7 font-ui text-xs font-medium tracking-[0.14em] uppercase text-[var(--he-obsidian-950)] hover:bg-[var(--he-ivory-100)] press-subtle"
          >
            <span>Open Contents</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/references"
            className="inline-flex min-h-[48px] items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors"
          >
            <span>Notes and References</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
