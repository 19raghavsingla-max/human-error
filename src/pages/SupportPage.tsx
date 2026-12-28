import { useEffect } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ExternalLink, Info } from 'lucide-react';
import { BOOK_CATALOG, setDocumentTitle } from '../lib/catalog';
import { SITE_CONFIG } from '../lib/config';

export function SupportPage() {
  const { supportPaymentUrl, supportProviderName } = SITE_CONFIG;
  const isConfigured = Boolean(supportPaymentUrl);

  useEffect(() => {
    setDocumentTitle(
      'Support HUMAN ERROR — Voluntary Reader Support',
      'HUMAN ERROR remains freely readable. Voluntary reader support helps sustain the independent publication.',
    );
  }, []);

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-5 py-14 sm:px-8 md:py-20">
      <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
        <header className="lg:col-span-5 space-y-4">
          <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-teal-text)]">
            Reader Support
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-normal leading-[1.04] text-[var(--text-heading)]">
            Keep the reading open.
          </h1>
          <p className="font-reading text-lg leading-relaxed text-[var(--text-secondary)]">
            <span className="italic" translate="no">{BOOK_CATALOG.title}</span> will remain free
            to read without paywalls, advertisements, or reader tracking.
          </p>
        </header>

        <div className="lg:col-span-7 space-y-8 max-w-[60ch]">
          <div className="space-y-4 font-reading text-[17.5px] leading-[1.78] text-[var(--text-primary)]">
            <p>
              Independent publishing carries modest, ongoing costs: domain registration, hosting
              infrastructure, archival preservation, and editorial revisions across editions.
            </p>
            <p className="text-[var(--text-secondary)]">
              Reader contributions are strictly voluntary. Choosing not to contribute never
              restricts access to any chapter, part, or reference once the edition is publicly
              released.
            </p>
          </div>

          <section
            aria-labelledby="support-status-heading"
            className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4"
          >
            {isConfigured && supportPaymentUrl ? (
              <>
                <h2
                  id="support-status-heading"
                  className="font-display text-2xl font-normal text-[var(--text-heading)]"
                >
                  Offer voluntary support
                </h2>
                <p className="font-reading text-base leading-relaxed text-[var(--text-secondary)]">
                  Contributions are handled directly through{' '}
                  <strong className="font-medium text-[var(--text-heading)]">
                    {supportProviderName ?? 'the author-approved payment provider'}
                  </strong>
                  . This website never collects or stores card, bank, or UPI details.
                </p>
                <a
                  href={supportPaymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center gap-2.5 rounded-[var(--radius-sm)] bg-[var(--he-ivory-200)] px-6 font-ui text-xs font-medium tracking-[0.14em] uppercase text-[var(--he-obsidian-950)] hover:bg-[var(--he-ivory-100)] transition-colors press-subtle"
                >
                  <span>Continue to {supportProviderName ?? 'Payment Link'}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2.5 text-[var(--accent-brass)]">
                  <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <p className="font-ui text-xs tracking-[0.16em] uppercase">
                    Pending Author Configuration
                  </p>
                </div>
                <h2
                  id="support-status-heading"
                  className="font-display text-2xl font-normal text-[var(--text-heading)]"
                >
                  Support links are not active yet.
                </h2>
                <p className="font-reading text-base leading-relaxed text-[var(--text-secondary)]">
                  No payment account, UPI handle, or external checkout link is configured in this
                  private preview build. A verified payment provider link (for example, an
                  author-approved Indian payment provider) will be enabled here only after the
                  author confirms account eligibility and approves publication.
                </p>
              </>
            )}
          </section>

          <div className="border-t border-[var(--border-subtle)] pt-6 space-y-3">
            <h2 className="font-ui text-xs tracking-[0.16em] uppercase text-[var(--text-muted)]">
              Non-financial ways to support
            </h2>
            <p className="font-reading text-base leading-relaxed text-[var(--text-secondary)]">
              Careful reading, thoughtful disagreement, and pointing out typographical or citation
              errors are just as valuable to the long-term accuracy of the book.
            </p>
            <Link
              to="/contact?category=correction"
              className="inline-flex min-h-[44px] items-center gap-2 font-ui text-xs tracking-[0.14em] uppercase text-[var(--accent-brass)] hover:text-[var(--text-heading)]"
            >
              <span>Submit feedback or a correction</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
