import { useEffect } from 'react';
import { Link } from 'react-router';
import { ArrowRight, BookOpen } from 'lucide-react';
import coverFront from '../assets/cover-front.webp';
import coverFrontSm from '../assets/cover-front-sm.webp';
import {
  BOOK_CATALOG,
  IS_PRIVATE_PREVIEW,
  PUBLICATION_MODE,
  formatRomanPart,
  getPartAccentVar,
  isChapterAvailable,
  setDocumentTitle,
} from '../lib/catalog';
import { useReader } from '../context/ReaderContext';
import { AstrolabeMotif } from '../components/AstrolabeMotif';
import { Reveal } from '../components/Reveal';
import { NewsletterForm } from '../components/NewsletterForm';

export function HomePage() {
  const { progress } = useReader();
  const hasSavedProgress = progress.updatedAt !== '' && progress.lastChapter >= 1;
  const excerptAvailable = isChapterAvailable(1);

  useEffect(() => {
    setDocumentTitle(
      'HUMAN ERROR — Philosophical Nonfiction by Raghav Singla',
      'An independent literary publication examining perception, memory, identity, relationships, ambition, power, responsibility, time, and meaning across six parts and 115 chapters.',
    );
  }, []);

  return (
    <div className="relative overflow-x-clip">
      {/* Opening Hero */}
      <section
        aria-labelledby="hero-title"
        className="relative border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
      >
        <AstrolabeMotif className="pointer-events-none absolute -top-24 -right-40 h-[560px] w-[560px] opacity-40 hidden lg:block" />

        <div className="relative mx-auto grid max-w-[var(--container-max)] grid-cols-1 items-center gap-12 px-5 py-14 sm:px-8 md:py-20 lg:grid-cols-12 lg:gap-16 lg:py-24">
          {/* Editorial column */}
          <div className="lg:col-span-7 space-y-7">
            <div className="space-y-3">
              <p className="font-ui text-xs tracking-[0.22em] uppercase text-[var(--accent-brass)]">
                {BOOK_CATALOG.subtitle} · {BOOK_CATALOG.totalParts} Parts ·{' '}
                {BOOK_CATALOG.totalChapters} Chapters
              </p>
              <h1
                id="hero-title"
                className="font-display text-5xl sm:text-7xl lg:text-[5.25rem] font-normal leading-[0.94] tracking-[0.06em] uppercase text-[var(--text-heading)]"
                translate="no"
              >
                {BOOK_CATALOG.title}
              </h1>
              <p className="font-display text-2xl sm:text-3xl tracking-[0.06em] text-[var(--text-secondary)]">
                by {BOOK_CATALOG.author}
              </p>
            </div>

            <blockquote className="max-w-[52ch] border-l border-[var(--accent-crimson)] pl-5 font-reading text-lg sm:text-[1.22rem] italic leading-[1.68] text-[var(--text-primary)]">
              “{BOOK_CATALOG.epigraph}”
            </blockquote>

            <p className="max-w-[56ch] font-reading text-base sm:text-[1.06rem] leading-[1.76] text-[var(--text-secondary)]">
              {BOOK_CATALOG.backCoverDescription[0]}
            </p>

            <div className="flex flex-wrap items-center gap-x-7 gap-y-4 pt-2">
              <Link
                to={hasSavedProgress ? `/read/${progress.lastChapter}` : '/read'}
                className="inline-flex min-h-[50px] items-center gap-3 rounded-[var(--radius-sm)] bg-[var(--he-ivory-200)] px-7 font-ui text-xs font-medium tracking-[0.14em] uppercase text-[var(--he-obsidian-950)] hover:bg-[var(--he-ivory-100)] transition-colors press-subtle"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>
                  {hasSavedProgress
                    ? `Resume Chapter ${progress.lastChapter}`
                    : excerptAvailable
                      ? 'Begin Reading'
                      : 'Explore the Edition'}
                </span>
              </Link>

              <Link
                to="/about"
                className="inline-flex min-h-[50px] items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors"
              >
                <span>About the Book</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {IS_PRIVATE_PREVIEW && (
              <p className="max-w-[56ch] font-ui text-xs leading-relaxed text-[var(--accent-brass)]/90">
                Publication mode: {PUBLICATION_MODE.replace('_', ' ')} — the complete table of
                contents, part introductions, and references are open to review; full chapter prose
                is excluded until author approval.
              </p>
            )}
          </div>

          {/* Approved Cover Artwork */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <figure className="relative w-full max-w-[340px] sm:max-w-[390px] lg:max-w-[410px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 rounded-full opacity-25 blur-3xl"
                style={{
                  background:
                    'radial-gradient(circle at 28% 45%, var(--accent-crimson), transparent 62%), radial-gradient(circle at 76% 58%, var(--accent-teal), transparent 62%)',
                }}
              />
              <img
                src={coverFront}
                srcSet={`${coverFrontSm} 480w, ${coverFront} 900w`}
                sizes="(max-width: 640px) 340px, (max-width: 1024px) 390px, 410px"
                width={900}
                height={1350}
                alt="Front cover artwork for HUMAN ERROR by Raghav Singla"
                fetchPriority="high"
                decoding="async"
                className="relative z-10 w-full h-auto rounded-[var(--radius-sm)] border border-[var(--border-subtle)] shadow-[0_28px_72px_rgba(0,0,0,0.68)]"
              />
              <figcaption className="mt-3 text-center lg:text-right font-ui text-[11px] tracking-[0.14em] uppercase text-[var(--text-muted)]">
                {BOOK_CATALOG.edition}
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Core Inquiry */}
      <section aria-labelledby="inquiry-heading" className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-[var(--container-max)] px-5 py-16 sm:px-8 md:py-24">
          <Reveal>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4 space-y-2">
                <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-teal-text)]">
                  The Premise
                </p>
                <h2
                  id="inquiry-heading"
                  className="font-display text-3xl sm:text-4xl font-normal leading-tight text-[var(--text-heading)]"
                >
                  Questions to think with, not conclusions to inherit.
                </h2>
              </div>
              <div className="lg:col-span-8 space-y-5 font-reading text-lg sm:text-[1.18rem] leading-[1.78] text-[var(--text-primary)] max-w-[62ch]">
                <p>{BOOK_CATALOG.backCoverDescription[1]}</p>
                <p className="text-[var(--text-secondary)]">
                  {BOOK_CATALOG.noteBeforeReading[1]}
                </p>
                <div className="pt-2">
                  <Link
                    to="/about#preface-heading"
                    className="inline-flex min-h-[44px] items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--accent-brass)] hover:text-[var(--text-heading)] transition-colors"
                  >
                    <span>Read the full Note Before Reading</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Six Parts Index */}
      <section
        aria-labelledby="parts-heading"
        className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/45"
      >
        <div className="mx-auto max-w-[var(--container-max)] px-5 py-16 sm:px-8 md:py-24">
          <Reveal>
            <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-8 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-2">
                <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]">
                  Architecture
                </p>
                <h2
                  id="parts-heading"
                  className="font-display text-3xl sm:text-5xl font-normal text-[var(--text-heading)]"
                >
                  Six Parts
                </h2>
              </div>
              <Link
                to="/read"
                className="inline-flex min-h-[44px] items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors"
              >
                <span>All {BOOK_CATALOG.totalChapters} Chapters</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <ol className="divide-y divide-[var(--border-subtle)]">
            {BOOK_CATALOG.parts.map((part, idx) => (
              <li key={part.number}>
                <Reveal delayMs={Math.min(idx * 40, 200)}>
                  <Link
                    to={`/part/${part.number}`}
                    className="group grid grid-cols-1 gap-4 py-8 transition-colors hover:bg-[var(--bg-surface-hover)]/45 md:grid-cols-12 md:items-baseline md:px-3"
                  >
                    <div className="md:col-span-2 flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: getPartAccentVar(part.number) }}
                      />
                      <span className="font-ui text-xs tracking-[0.18em] uppercase text-[var(--text-muted)] tabular-nums">
                        Part {formatRomanPart(part.number)}
                      </span>
                    </div>

                    <div className="md:col-span-4">
                      <h3 className="font-display text-2xl sm:text-[1.75rem] font-normal text-[var(--text-heading)] group-hover:text-[var(--accent-brass)] transition-colors">
                        {part.title}
                      </h3>
                      <p className="mt-1 font-ui text-[11px] tracking-[0.14em] uppercase text-[var(--text-muted)] tabular-nums">
                        Chapters {part.chapterStart}–{part.chapterEnd} · p.&nbsp;{part.pageStart}
                      </p>
                    </div>

                    <p className="md:col-span-5 font-reading text-[15.5px] leading-[1.7] text-[var(--text-secondary)]">
                      {part.intro}
                    </p>

                    <div className="md:col-span-1 flex md:justify-end">
                      <ArrowRight
                        className="h-4 w-4 text-[var(--text-muted)] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[var(--text-heading)]"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Author & Reader Support */}
      <section aria-labelledby="author-section-heading" className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto grid max-w-[var(--container-max)] grid-cols-1 gap-14 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5">
            <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]">
              The Author
            </p>
            <h2
              id="author-section-heading"
              className="font-display text-3xl sm:text-4xl font-normal text-[var(--text-heading)]"
            >
              {BOOK_CATALOG.author}
            </h2>
            <p className="font-reading text-lg leading-[1.78] text-[var(--text-secondary)] max-w-[58ch]">
              {BOOK_CATALOG.aboutAuthor}
            </p>
            <Link
              to="/author"
              className="inline-flex min-h-[44px] items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-heading)] hover:text-[var(--accent-brass)] transition-colors"
            >
              <span>Author page</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[var(--border-subtle)] lg:pl-12 space-y-5">
            <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-teal-text)]">
              Independent Publication
            </p>
            <h2 className="font-display text-3xl font-normal text-[var(--text-heading)]">
              Free to read, optionally supported.
            </h2>
            <p className="font-reading text-[16px] leading-[1.74] text-[var(--text-secondary)]">
              <span className="italic" translate="no">HUMAN ERROR</span> is prepared as an open,
              distraction-free publication without advertising or tracking. Reader contributions,
              once enabled by the author, remain entirely voluntary.
            </p>
            <Link
              to="/support"
              className="inline-flex min-h-[44px] items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--accent-teal-text)] hover:text-[var(--text-heading)] transition-colors"
            >
              <span>About reader support</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Newsletter Notice */}
      <section aria-labelledby="newsletter-heading" className="bg-[var(--bg-surface)]/30">
        <div className="mx-auto grid max-w-[var(--container-max)] grid-cols-1 gap-10 px-5 py-16 sm:px-8 md:py-20 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]">
              Publication Notices
            </p>
            <h2
              id="newsletter-heading"
              className="font-display text-3xl font-normal text-[var(--text-heading)]"
            >
              Follow the release
            </h2>
            <p className="font-reading text-[16px] leading-[1.7] text-[var(--text-secondary)] max-w-[42ch]">
              Receive infrequent notes when approved excerpts or the full edition open to readers.
            </p>
          </div>
          <div className="lg:col-span-7">
            <NewsletterForm />
          </div>
        </div>
      </section>
    </div>
  );
}
