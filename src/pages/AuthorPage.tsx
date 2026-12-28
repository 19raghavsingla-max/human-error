import { useEffect } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { BOOK_CATALOG, setDocumentTitle } from '../lib/catalog';
import { AstrolabeMotif } from '../components/AstrolabeMotif';
import { Reveal } from '../components/Reveal';

export function AuthorPage() {
  useEffect(() => {
    setDocumentTitle(
      `About ${BOOK_CATALOG.author} — HUMAN ERROR`,
      BOOK_CATALOG.aboutAuthor,
    );
  }, []);

  return (
    <div className="relative overflow-hidden">
      <AstrolabeMotif className="pointer-events-none absolute -right-48 top-12 h-[520px] w-[520px] opacity-35 hidden md:block" />

      <div className="relative mx-auto max-w-[var(--container-max)] px-5 py-16 sm:px-8 md:py-24">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-3">
            <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]">
              About the Author
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-normal text-[var(--text-heading)]">
              {BOOK_CATALOG.author}
            </h1>
            <p className="font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-muted)]">
              Author of <span className="italic" translate="no">Human Error</span>
            </p>
          </div>

          <div className="lg:col-span-8 space-y-8 max-w-[60ch]">
            <p className="font-reading text-xl sm:text-[1.45rem] leading-[1.68] text-[var(--text-primary)]">
              {BOOK_CATALOG.aboutAuthor}
            </p>

            <Reveal>
            <div className="border-t border-[var(--border-subtle)] pt-8 space-y-4">
              <h2 className="font-display text-2xl font-normal text-[var(--text-heading)]">
                Published Work in Preparation
              </h2>
              <div className="space-y-2 font-reading text-base leading-relaxed text-[var(--text-secondary)]">
                <p>
                  <span className="text-[var(--text-heading)] italic" translate="no">HUMAN ERROR</span> —{' '}
                  {BOOK_CATALOG.subtitle}
                </p>
                <p className="font-ui text-xs tracking-[0.12em] uppercase text-[var(--text-muted)] tabular-nums">
                  {BOOK_CATALOG.edition} · {BOOK_CATALOG.printSpec}
                </p>
              </div>
              <p className="font-ui text-xs leading-relaxed text-[var(--text-muted)]">
                Biography reproduced verbatim from page&nbsp;330 of the approved v5.0 manuscript. No external accolades, credentials, or recognition have been added.
              </p>
            </div>
            </Reveal>

            <div className="flex flex-wrap gap-6 pt-2">
              <Link
                to="/about"
                className="inline-flex min-h-[44px] items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--accent-brass)] hover:text-[var(--text-heading)] transition-colors"
              >
                <span>About the Book</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex min-h-[44px] items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors"
              >
                <span>Correspondence &amp; Corrections</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
