import { useEffect } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen } from 'lucide-react';
import coverFront from '../assets/cover-front.webp';
import coverFrontSm from '../assets/cover-front-sm.webp';
import {
  BOOK_CATALOG,
  IS_PRIVATE_PREVIEW,
  PUBLICATION_MODE,
  formatRomanPart,
  getChapterContent,
  getChapterMeta,
  getPartAccentVar,
  isChapterAvailable,
  setDocumentTitle,
} from '../lib/catalog';
import { useReader } from '../context/ReaderContext';
import { HeroVisual } from '../components/HeroVisual';
import { Reveal } from '../components/Reveal';
import { NewsletterForm } from '../components/NewsletterForm';
import { heroLineVariants, staggerContainer } from '../lib/motion';

const EXCERPT_SELECTIONS = [
  { chapter: 1, paragraphCount: 3 },
  { chapter: 2, paragraphCount: 2 },
  { chapter: 3, paragraphCount: 2 },
] as const;

export function HomePage() {
  const { progress } = useReader();
  const hasSavedProgress = progress.updatedAt !== '' && progress.lastChapter >= 1;
  const firstExcerptOpen = isChapterAvailable(1);

  const selectedPassages = EXCERPT_SELECTIONS.map(({ chapter, paragraphCount }) => {
    const meta = getChapterMeta(chapter);
    const body = getChapterContent(chapter);
    if (!meta || !body) return null;
    return {
      meta,
      lines: body.paragraphs.slice(0, paragraphCount).map((p) => p.replace(/\[\^\d+\]|\*/g, '')),
    };
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  useEffect(() => {
    setDocumentTitle(
      'HUMAN ERROR — Philosophical Nonfiction by Raghav Singla',
      'A philosophical exploration of the realities we construct and the truths we avoid. Six parts and 115 chapters by Raghav Singla.',
    );
  }, []);

  return (
    <div className="relative overflow-x-clip">
      {/* 1. Cinematic 3D Opening Hero — The Fractured Reality */}
      <section
        aria-labelledby="hero-title"
        className="relative border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
      >
        <div className="relative mx-auto grid max-w-[var(--container-max)] grid-cols-1 items-center gap-10 px-5 py-12 sm:px-8 md:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
          {/* Editorial typography column */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="lg:col-span-6 space-y-6"
          >
            <motion.p
              variants={heroLineVariants}
              className="font-ui text-xs tracking-[0.22em] uppercase text-[var(--accent-brass)]"
            >
              {BOOK_CATALOG.subtitle} · {BOOK_CATALOG.totalParts} Parts ·{' '}
              {BOOK_CATALOG.totalChapters} Chapters
            </motion.p>

            <div className="space-y-2">
              <motion.h1
                id="hero-title"
                variants={heroLineVariants}
                className="font-display text-6xl sm:text-7xl lg:text-[5.5rem] font-normal leading-[0.9] tracking-[0.06em] uppercase text-[var(--text-heading)]"
                translate="no"
              >
                <span className="block">Human</span>
                <span className="block">Error</span>
              </motion.h1>
              <motion.p
                variants={heroLineVariants}
                className="font-display text-2xl sm:text-3xl tracking-[0.04em] text-[var(--text-secondary)] pt-1"
              >
                Author: {BOOK_CATALOG.author}
              </motion.p>
            </div>

            <motion.p
              variants={heroLineVariants}
              className="max-w-[48ch] border-l border-[var(--accent-crimson)] pl-5 font-reading text-lg sm:text-[1.24rem] italic leading-[1.64] text-[var(--text-primary)]"
            >
              A philosophical exploration of the realities we construct and the truths we avoid.
            </motion.p>

            <motion.div
              variants={heroLineVariants}
              className="flex flex-wrap items-center gap-x-7 gap-y-4 pt-2"
            >
              <Link
                to={
                  hasSavedProgress
                    ? `/read/${progress.lastChapter}`
                    : firstExcerptOpen
                      ? '/read/1'
                      : '/read'
                }
                className="inline-flex min-h-[50px] items-center gap-3 rounded-[var(--radius-sm)] bg-[var(--he-ivory-200)] px-7 font-ui text-xs font-medium tracking-[0.14em] uppercase text-[var(--he-obsidian-950)] hover:bg-[var(--he-ivory-100)] transition-colors press-subtle"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>
                  {hasSavedProgress
                    ? `Resume Chapter ${progress.lastChapter}`
                    : 'Read the Book'}
                </span>
              </Link>

              <Link
                to="/about"
                className="inline-flex min-h-[50px] items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors"
              >
                <span>Explore the Ideas</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </motion.div>

            {IS_PRIVATE_PREVIEW ? (
              <p className="max-w-[52ch] font-ui text-xs leading-relaxed text-[var(--accent-brass)]/90">
                Publication mode: {PUBLICATION_MODE.replace('_', ' ')} — chapter prose is excluded
                pending author approval.
              </p>
            ) : PUBLICATION_MODE === 'PUBLIC_EXCERPTS' ? (
              <p className="max-w-[52ch] font-ui text-xs leading-relaxed text-[var(--accent-teal-text)]">
                Public Excerpts Edition — Chapters 1–3 are open to read freely; Chapters 4–115
                remain withheld pending author approval.
              </p>
            ) : null}
          </motion.div>

          {/* Immersive 3D Sculpture / Approved Cover Fallback */}
          <div className="lg:col-span-6">
            <HeroVisual editionLabel={BOOK_CATALOG.edition} />
          </div>
        </div>
      </section>

      {/* 2. Philosophical Introduction & Approved Cover Artwork */}
      <section aria-labelledby="inquiry-heading" className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto grid max-w-[var(--container-max)] grid-cols-1 items-center gap-12 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-12">
          <div className="lg:col-span-4 flex justify-center lg:justify-start">
            <Reveal>
              <figure className="relative w-full max-w-[270px] sm:max-w-[300px]">
                <img
                  src={coverFront}
                  srcSet={`${coverFrontSm} 480w, ${coverFront} 900w`}
                  sizes="(max-width: 640px) 270px, 300px"
                  width={900}
                  height={1350}
                  alt="Approved front cover artwork for HUMAN ERROR by Raghav Singla"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-auto rounded-[var(--radius-sm)] border border-[var(--border-subtle)] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
                />
                <figcaption className="mt-3 font-ui text-[10px] tracking-[0.16em] uppercase text-[var(--text-muted)] text-center lg:text-left">
                  {BOOK_CATALOG.edition} · {BOOK_CATALOG.totalPages} Print Pages
                </figcaption>
              </figure>
            </Reveal>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <Reveal delayMs={60}>
              <div className="space-y-4">
                <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-teal-text)]">
                  The Central Question
                </p>
                <h2
                  id="inquiry-heading"
                  className="font-display text-3xl sm:text-5xl font-normal leading-[1.06] text-[var(--text-heading)] max-w-[22ch]"
                >
                  {BOOK_CATALOG.epigraph}
                </h2>
              </div>
            </Reveal>

            <Reveal delayMs={120}>
              <div className="space-y-5 font-reading text-lg sm:text-[1.16rem] leading-[1.78] text-[var(--text-secondary)] max-w-[62ch]">
                <p>{BOOK_CATALOG.backCoverDescription[0]}</p>
                <p>{BOOK_CATALOG.backCoverDescription[1]}</p>
                <div className="pt-2">
                  <Link
                    to="/about#preface-heading"
                    className="inline-flex min-h-[44px] items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--accent-brass)] hover:text-[var(--text-heading)] transition-colors"
                  >
                    <span>Read A Note Before Reading</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 3. Six-Part Structure */}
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
                <Reveal delayMs={Math.min(idx * 45, 220)}>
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

      {/* 4. Selected Passages (verbatim from approved PUBLIC_EXCERPTS only) */}
      {selectedPassages.length > 0 && (
        <section
          aria-labelledby="passages-heading"
          className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
        >
          <div className="mx-auto max-w-[var(--container-max)] px-5 py-16 sm:px-8 md:py-24 space-y-12">
            <Reveal>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)] pb-6">
                <div className="space-y-2">
                  <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-crimson-text)]">
                    Selected Passages
                  </p>
                  <h2
                    id="passages-heading"
                    className="font-display text-3xl sm:text-5xl font-normal text-[var(--text-heading)]"
                  >
                    From the Opening Chapters
                  </h2>
                </div>
                <p className="font-ui text-[11px] tracking-[0.14em] uppercase text-[var(--text-muted)]">
                  Approved Public Excerpts · Ch. 1–3
                </p>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
              {selectedPassages.map(({ meta, lines }, idx) => (
                <Reveal key={meta.number} delayMs={idx * 70}>
                  <article className="flex h-full flex-col justify-between border-l border-[var(--border-strong)] pl-6 space-y-6">
                    <div className="space-y-4">
                      <p className="font-ui text-[11px] tracking-[0.16em] uppercase text-[var(--accent-brass)] tabular-nums">
                        Chapter {meta.number} · {meta.title}
                      </p>
                      <blockquote className="space-y-3 font-reading text-[17px] leading-[1.7] text-[var(--text-primary)]">
                        {lines.map((line, i) => (
                          <p key={i}>{line}</p>
                        ))}
                      </blockquote>
                    </div>

                    <Link
                      to={`/read/${meta.number}`}
                      className="inline-flex min-h-[40px] items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors"
                    >
                      <span>Continue Chapter {meta.number}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. About the Author & Independent Publication */}
      <section aria-labelledby="author-section-heading" className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto grid max-w-[var(--container-max)] grid-cols-1 gap-14 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-12">
          <Reveal className="lg:col-span-7 space-y-5">
            <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]">
              About the Author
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
          </Reveal>

          <Reveal delayMs={80} className="lg:col-span-5 lg:border-l lg:border-[var(--border-subtle)] lg:pl-12 space-y-5">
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
              <span>Support the edition</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 6. Final Minimal Reading Invitation & Notices */}
      <section aria-labelledby="invitation-heading" className="bg-[var(--bg-surface)]/30">
        <div className="mx-auto max-w-[var(--container-max)] px-5 py-20 sm:px-8 md:py-28">
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:items-start">
            <Reveal className="lg:col-span-6 space-y-6">
              <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-crimson-text)]">
                Enter the Book
              </p>
              <h2
                id="invitation-heading"
                className="font-display text-4xl sm:text-5xl font-normal leading-[1.04] text-[var(--text-heading)] max-w-[16ch]"
              >
                Read these pages as questions to think with.
              </h2>
              <div className="flex flex-wrap gap-5 pt-2">
                <Link
                  to={firstExcerptOpen ? '/read/1' : '/read'}
                  className="inline-flex min-h-[50px] items-center gap-3 rounded-[var(--radius-sm)] bg-[var(--he-ivory-200)] px-7 font-ui text-xs font-medium tracking-[0.14em] uppercase text-[var(--he-obsidian-950)] hover:bg-[var(--he-ivory-100)] transition-colors press-subtle"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>{firstExcerptOpen ? 'Begin Chapter 1' : 'Explore Contents'}</span>
                </Link>
              </div>
            </Reveal>

            <Reveal delayMs={80} className="lg:col-span-6 space-y-4">
              <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]">
                Publication Notices
              </p>
              <p className="font-reading text-[16px] leading-[1.7] text-[var(--text-secondary)] max-w-[44ch]">
                Receive infrequent notes when additional chapters or the full edition open to
                readers.
              </p>
              <NewsletterForm />
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  );
}
