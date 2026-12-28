import { useEffect } from 'react';
import { Link } from 'react-router';
import { setDocumentTitle } from '../lib/catalog';

export function NotFoundPage() {
  useEffect(() => {
    setDocumentTitle('Page Not Found — HUMAN ERROR', undefined, { robotsIndexable: false });
  }, []);

  return (
    <div className="mx-auto flex min-h-[62vh] max-w-[var(--container-max)] flex-col items-start justify-center px-5 py-20 sm:px-8">
      <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]">
        404 · Unlisted Page
      </p>
      <h1 className="mt-3 font-display text-4xl sm:text-6xl font-normal text-[var(--text-heading)]">
        Nothing rests at this address.
      </h1>
      <p className="mt-4 max-w-[50ch] font-reading text-lg leading-relaxed text-[var(--text-secondary)]">
        The page or chapter you requested does not exist in this edition. Return to the opening page
        or browse the complete table of contents.
      </p>
      <div className="mt-8 flex flex-wrap gap-6">
        <Link
          to="/"
          className="inline-flex min-h-[46px] items-center rounded-[var(--radius-sm)] bg-[var(--he-ivory-200)] px-6 font-ui text-xs font-medium tracking-[0.14em] uppercase text-[var(--he-obsidian-950)] hover:bg-[var(--he-ivory-100)] transition-colors press-subtle"
        >
          Return home
        </Link>
        <Link
          to="/read"
          className="inline-flex min-h-[46px] items-center font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors"
        >
          Open Contents
        </Link>
      </div>
    </div>
  );
}
