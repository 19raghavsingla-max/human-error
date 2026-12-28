import { useEffect, useId, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { Check, Copy } from 'lucide-react';
import { BOOK_CATALOG, setDocumentTitle } from '../lib/catalog';
import { SITE_CONFIG } from '../lib/config';

type Category = 'general' | 'feedback' | 'correction' | 'press';
type SubmitState = 'idle' | 'submitting' | 'success' | 'error' | 'draft';

interface FormErrors {
  name?: string;
  email?: string;
  chapterRef?: string;
  message?: string;
}

const CATEGORY_LABELS: Record<Category, string> = {
  general: 'General Enquiry',
  feedback: 'Reader Feedback',
  correction: 'Correction Report',
  press: 'Editorial / Rights Enquiry',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactPage() {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get('category');
  const resolvedCategory: Category =
    initialCategory === 'correction' ||
    initialCategory === 'feedback' ||
    initialCategory === 'press'
      ? initialCategory
      : 'general';

  const idPrefix = useId();
  const [category, setCategory] = useState<Category>(resolvedCategory);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [chapterRef, setChapterRef] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [draftText, setDraftText] = useState('');
  const [copied, setCopied] = useState(false);

  const isConfigured = Boolean(SITE_CONFIG.contactEndpoint);

  useEffect(() => {
    setDocumentTitle(
      'Contact & Corrections — HUMAN ERROR',
      'Send reader feedback, correction reports, or general enquiries regarding HUMAN ERROR by Raghav Singla.',
    );
  }, []);

  useEffect(() => {
    if (
      initialCategory === 'correction' ||
      initialCategory === 'feedback' ||
      initialCategory === 'press' ||
      initialCategory === 'general'
    ) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);

  function validate(): FormErrors {
    const next: FormErrors = {};
    if (name.trim().length < 2) {
      next.name = 'Please enter your name (at least 2 characters).';
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      next.email = 'Please enter a valid return email address.';
    }
    if (chapterRef.trim()) {
      const numeric = Number(chapterRef.trim());
      if (!Number.isInteger(numeric) || numeric < 1 || numeric > BOOK_CATALOG.totalChapters) {
        next.chapterRef = `Enter a chapter number between 1 and ${BOOK_CATALOG.totalChapters}, or leave blank.`;
      }
    }
    if (message.trim().length < 15) {
      next.message = 'Please write at least 15 characters so your note can be understood.';
    }
    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    setCopied(false);

    if (Object.keys(validationErrors).length > 0) {
      setSubmitState('idle');
      setStatusMessage('');
      return;
    }

    const payload = {
      category: CATEGORY_LABELS[category],
      name: name.trim(),
      email: email.trim(),
      chapter: chapterRef.trim() ? Number(chapterRef.trim()) : null,
      message: message.trim(),
    };

    if (!SITE_CONFIG.contactEndpoint) {
      const formatted = [
        `Subject: [HUMAN ERROR] ${payload.category}${payload.chapter ? ` — Ch. ${payload.chapter}` : ''}`,
        `From: ${payload.name} <${payload.email}>`,
        '',
        payload.message,
      ].join('\n');
      setDraftText(formatted);
      setSubmitState('draft');
      setStatusMessage(
        'Direct submission is not enabled in private preview. Your message has been formatted below so you can copy it locally. Nothing was transmitted.',
      );
      return;
    }

    setSubmitState('submitting');
    setStatusMessage('');

    try {
      const response = await fetch(SITE_CONFIG.contactEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error('Submission failed');
      }
      setSubmitState('success');
      setStatusMessage('Thank you. Your message has been delivered to the author inbox endpoint.');
      setName('');
      setEmail('');
      setChapterRef('');
      setMessage('');
    } catch {
      setSubmitState('error');
      setStatusMessage(
        'Could not deliver the form right now. Please try again shortly.',
      );
    }
  }

  async function handleCopyDraft() {
    try {
      await navigator.clipboard.writeText(draftText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-5 py-14 sm:px-8 md:py-20">
      <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
        <header className="lg:col-span-5 space-y-5">
          <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]">
            Correspondence
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-normal leading-[1.04] text-[var(--text-heading)]">
            Contact &amp; Corrections
          </h1>
          <p className="font-reading text-lg leading-relaxed text-[var(--text-secondary)]">
            Use this form for general enquiries, thoughtful reader responses, or reporting
            typographical and citation corrections.
          </p>
          <div className="border-t border-[var(--border-subtle)] pt-6 space-y-2 font-ui text-xs leading-relaxed text-[var(--text-muted)]">
            <p className="uppercase tracking-[0.14em] text-[var(--text-secondary)]">
              Privacy note
            </p>
            <p>
              To protect the author’s privacy, no personal email address, phone number, or physical
              mailing address is published on this website.
            </p>
            {!isConfigured && (
              <p className="text-[var(--accent-brass)]">
                Private preview mode: direct email relay is disabled until configured by the author.
              </p>
            )}
          </div>
        </header>

        <div className="lg:col-span-7 max-w-[60ch]">
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <fieldset className="space-y-2">
              <legend className="font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]">
                Category
              </legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(Object.keys(CATEGORY_LABELS) as Category[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    aria-pressed={category === key}
                    className={`min-h-[44px] rounded-[var(--radius-sm)] border px-4 text-left font-ui text-xs tracking-[0.06em] transition-colors ${
                      category === key
                        ? 'border-[var(--accent-brass)] bg-[var(--accent-brass)]/14 text-[var(--text-heading)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-heading)]'
                    }`}
                  >
                    {CATEGORY_LABELS[key]}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-name`}
                  className="block font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]"
                >
                  Your name
                </label>
                <input
                  id={`${idPrefix}-name`}
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? `${idPrefix}-name-err` : undefined}
                  className="mt-2 min-h-[46px] w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 font-ui text-sm text-[var(--text-primary)] focus:border-[var(--accent-brass)] focus:outline-none"
                />
                {errors.name && (
                  <p id={`${idPrefix}-name-err`} role="alert" className="mt-1.5 font-ui text-xs text-[var(--accent-crimson-text)]">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-email`}
                  className="block font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]"
                >
                  Return email
                </label>
                <input
                  id={`${idPrefix}-email`}
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? `${idPrefix}-email-err` : undefined}
                  className="mt-2 min-h-[46px] w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 font-ui text-sm text-[var(--text-primary)] focus:border-[var(--accent-brass)] focus:outline-none"
                />
                {errors.email && (
                  <p id={`${idPrefix}-email-err`} role="alert" className="mt-1.5 font-ui text-xs text-[var(--accent-crimson-text)]">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-chapter`}
                className="block font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]"
              >
                Chapter reference <span className="text-[var(--text-muted)]">(optional, 1–115)</span>
              </label>
              <input
                id={`${idPrefix}-chapter`}
                name="chapter"
                type="number"
                min={1}
                max={BOOK_CATALOG.totalChapters}
                inputMode="numeric"
                value={chapterRef}
                onChange={(e) => {
                  setChapterRef(e.target.value);
                  if (errors.chapterRef) setErrors((prev) => ({ ...prev, chapterRef: undefined }));
                }}
                aria-invalid={Boolean(errors.chapterRef)}
                aria-describedby={errors.chapterRef ? `${idPrefix}-chapter-err` : undefined}
                placeholder="e.g. 14"
                className="mt-2 min-h-[46px] w-full max-w-[12rem] rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 font-ui text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] tabular-nums focus:border-[var(--accent-brass)] focus:outline-none"
              />
              {errors.chapterRef && (
                <p id={`${idPrefix}-chapter-err`} role="alert" className="mt-1.5 font-ui text-xs text-[var(--accent-crimson-text)]">
                  {errors.chapterRef}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-message`}
                className="block font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]"
              >
                Message
              </label>
              <textarea
                id={`${idPrefix}-message`}
                name="message"
                rows={6}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                }}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? `${idPrefix}-message-err` : undefined}
                placeholder={
                  category === 'correction'
                    ? 'Include the passage phrase, page or chapter number, and suggested correction.'
                    : 'Share your note clearly and concisely.'
                }
                className="mt-2 w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 font-reading text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-brass)] focus:outline-none"
              />
              {errors.message && (
                <p id={`${idPrefix}-message-err`} role="alert" className="mt-1.5 font-ui text-xs text-[var(--accent-crimson-text)]">
                  {errors.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitState === 'submitting'}
              className="inline-flex min-h-[48px] items-center rounded-[var(--radius-sm)] bg-[var(--he-ivory-200)] px-7 font-ui text-xs font-medium tracking-[0.14em] uppercase text-[var(--he-obsidian-950)] hover:bg-[var(--he-ivory-100)] disabled:opacity-50 transition-colors press-subtle"
            >
              {submitState === 'submitting'
                ? 'Sending…'
                : isConfigured
                  ? 'Send message'
                  : 'Prepare local draft'}
            </button>

            {statusMessage && (
              <p
                role="status"
                aria-live="polite"
                className={`font-ui text-xs leading-relaxed ${
                  submitState === 'error'
                    ? 'text-[var(--accent-crimson-text)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {statusMessage}
              </p>
            )}

            {submitState === 'draft' && draftText && (
              <div className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-ui text-[11px] tracking-[0.14em] uppercase text-[var(--accent-brass)]">
                    Prepared draft (local only)
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyDraft}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3 font-ui text-[11px] uppercase tracking-[0.1em] text-[var(--text-primary)] hover:border-[var(--accent-brass)]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--accent-teal-text)]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy text</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap break-words font-ui text-xs leading-relaxed text-[var(--text-secondary)]">
                  {draftText}
                </pre>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
