import { Link } from 'react-router';
import { BOOK_CATALOG, IS_PRIVATE_PREVIEW, PUBLICATION_MODE } from '../lib/catalog';

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/70">
      <div className="mx-auto max-w-[var(--container-max)] px-5 py-14 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <p className="font-display text-2xl tracking-[0.18em] uppercase text-[var(--text-heading)]" translate="no">
              {BOOK_CATALOG.title}
            </p>
            <p className="font-reading text-[15px] leading-relaxed text-[var(--text-secondary)] max-w-sm">
              {BOOK_CATALOG.subtitle} by {BOOK_CATALOG.author}. Six parts, {BOOK_CATALOG.totalChapters}{' '}
              chapters. {BOOK_CATALOG.edition}.
            </p>
            {IS_PRIVATE_PREVIEW ? (
              <p className="font-ui text-[11px] tracking-[0.12em] uppercase text-[var(--accent-brass)] pt-1">
                Mode: {PUBLICATION_MODE.replace('_', ' ')} — Search indexing disabled
              </p>
            ) : PUBLICATION_MODE === 'PUBLIC_EXCERPTS' ? (
              <p className="font-ui text-[11px] tracking-[0.12em] uppercase text-[var(--accent-teal-text)] pt-1">
                Public Excerpts Edition — Chapters 1–3 open; full manuscript pending approval
              </p>
            ) : null}
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="font-ui text-[11px] font-medium tracking-[0.16em] uppercase text-[var(--text-muted)]">
              Reading
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/read" className="text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors">
                  Contents &amp; Reader
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors">
                  About the Book
                </Link>
              </li>
              <li>
                <Link to="/part/1" className="text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors">
                  Part I — The Stories We Live Inside
                </Link>
              </li>
              <li>
                <Link to="/references" className="text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors">
                  Notes and References
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h2 className="font-ui text-[11px] font-medium tracking-[0.16em] uppercase text-[var(--text-muted)]">
              Publication
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/author" className="text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors">
                  About Raghav Singla
                </Link>
              </li>
              <li>
                <Link to="/support" className="text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors">
                  Support the Independent Edition
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors">
                  Contact &amp; Corrections
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>{BOOK_CATALOG.copyright}</p>
          <p>No tracking cookies. Reading preferences and progress remain strictly on this device.</p>
        </div>
      </div>
    </footer>
  );
}
