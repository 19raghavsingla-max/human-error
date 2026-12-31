import { useEffect } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { BOOK_CATALOG, getChapterMeta, setDocumentTitle } from '../lib/catalog';
import { trackEvent } from '../lib/analytics';
import { Reveal } from '../components/Reveal';

export function ReferencesPage() {
  useEffect(() => {
    setDocumentTitle(
      'Notes and References — HUMAN ERROR',
      'Verified bibliographic sources cited in HUMAN ERROR by Raghav Singla, reproduced from page 329 of the v5.0 manuscript.',
      {
        pageType: 'CollectionPage',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Notes and References', path: '/references' },
        ],
      },
    );
  }, []);

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-5 py-14 sm:px-8 md:py-20">
      <header className="max-w-[64ch] space-y-4 border-b border-[var(--border-subtle)] pb-12">
        <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]">
          Scholarly Apparatus · p.&nbsp;329
        </p>
        <h1 className="font-display text-4xl sm:text-6xl font-normal leading-[1.02] text-[var(--text-heading)]">
          Notes and References
        </h1>
        <p className="font-reading text-lg leading-relaxed text-[var(--text-secondary)]">
          Where empirical research is discussed in <em translate="no">HUMAN ERROR</em>, the edition
          cites only verified primary works. External links are provided solely for verified DOIs;
          no citations have been fabricated or embellished.
        </p>
      </header>

      <ol className="divide-y divide-[var(--border-subtle)]">
        {BOOK_CATALOG.references.map((ref, idx) => {
          const chMeta = getChapterMeta(ref.chapter);
          return (
            <li
              key={ref.number}
              id={`ref-${ref.number}`}
              className="scroll-mt-24 py-9"
            >
              <Reveal delayMs={Math.min(idx * 40, 200)} className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-2 flex items-baseline gap-3">
                <span className="font-display text-3xl text-[var(--accent-brass)] tabular-nums">
                  {String(ref.number).padStart(2, '0')}
                </span>
                <span className="font-ui text-xs tracking-[0.12em] uppercase text-[var(--text-muted)] tabular-nums">
                  {ref.year}
                </span>
              </div>

              <div className="md:col-span-7 space-y-2">
                <p className="font-ui text-[11px] tracking-[0.14em] uppercase text-[var(--accent-teal-text)]">
                  {ref.topic}
                </p>
                <p className="font-reading text-lg leading-[1.68] text-[var(--text-primary)]">
                  {ref.citation}
                </p>
                {ref.verifiedUrl && (
                  <a
                    href={ref.verifiedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('external_link_click', { label: 'doi_reference', ref: ref.number })}
                    className="inline-flex min-h-[36px] items-center gap-1.5 font-ui text-xs tracking-[0.06em] text-[var(--accent-teal-text)] underline underline-offset-4 hover:text-[var(--text-heading)] break-all"
                  >
                    <span>{ref.verifiedUrl}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                )}
              </div>

              <div className="md:col-span-3 md:text-right">
                <Link
                  to={`/read/${ref.chapter}`}
                  className="inline-flex min-h-[36px] items-start md:justify-end gap-1.5 text-left md:text-right font-ui text-xs leading-snug tracking-[0.1em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors"
                >
                  <ArrowLeft className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Ch.&nbsp;{ref.chapter}
                    {chMeta ? ` · ${chMeta.title}` : ''}
                  </span>
                </Link>
              </div>
              </Reveal>
            </li>
          );
        })}
      </ol>

      <aside className="mt-10 border-t border-[var(--border-subtle)] pt-8 max-w-[64ch] space-y-3">
        <h2 className="font-display text-2xl font-normal text-[var(--text-heading)]">
          Reporting a citation issue
        </h2>
        <p className="font-reading text-[15.5px] leading-relaxed text-[var(--text-secondary)]">
          If you notice an inaccurate citation, broken DOI, or typographical error in a reference
          entry, please submit a note through the{' '}
          <Link
            to="/reviews"
            className="text-[var(--accent-brass)] underline underline-offset-4 hover:text-[var(--text-heading)]"
          >
            Reader Reviews page
          </Link>
          .
        </p>
      </aside>
    </div>
  );
}
