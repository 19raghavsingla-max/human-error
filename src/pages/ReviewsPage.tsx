import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import rawApprovedReviews from '../data/approved-reviews.json';
import { BOOK_CATALOG, getChapterMeta, setDocumentTitle } from '../lib/catalog';
import { trackEvent } from '../lib/analytics';
import { EASE_EDITORIAL } from '../lib/motion';
import { Reveal } from '../components/Reveal';
import type { ApprovedReview, ReviewCategory } from '../types/book';

const APPROVED_REVIEWS: ApprovedReview[] = rawApprovedReviews as ApprovedReview[];

const REVIEW_CATEGORIES: readonly ReviewCategory[] = [
  'General Review',
  'Thoughtful Criticism',
  'Favourite Chapter',
  'Correction / Typographical Error',
  'Other',
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

interface FormErrors {
  readerName?: string;
  email?: string;
  chapter?: string;
  message?: string;
}

export function ReviewsPage() {
  const idPrefix = useId();
  const mountedAtRef = useRef<number>(Date.now());
  const submissionKeyRef = useRef<string>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : String(Date.now()),
  );

  const [readerName, setReaderName] = useState('');
  const [email, setEmail] = useState('');
  const [title, setTitle] = useState('');
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [category, setCategory] = useState<ReviewCategory>('General Review');
  const [chapter, setChapter] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');

  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    setDocumentTitle(
      'Reader Reviews — HUMAN ERROR',
      'Share what HUMAN ERROR by Raghav Singla made you question, reconsider, or see differently. Reviews are published only after author approval.',
      {
        robotsIndexable: true,
        pageType: 'WebPage',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Reader Reviews', path: '/reviews' },
        ],
      },
    );
  }, []);

  const displayedRating = hoverRating || rating;

  const sortedReviews = useMemo(
    () => [...APPROVED_REVIEWS].sort((a, b) => b.approvedAt.localeCompare(a.approvedAt)),
    [],
  );

  function validate(): FormErrors {
    const next: FormErrors = {};
    if (readerName.trim().length < 2) {
      next.readerName = 'Enter your name (at least 2 characters).';
    }
    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) {
      next.email = 'Enter a valid email address, or leave this optional field blank.';
    }
    if (chapter.trim()) {
      const parsed = Number(chapter.trim());
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > BOOK_CATALOG.totalChapters) {
        next.chapter = `Enter a whole chapter number between 1 and ${BOOK_CATALOG.totalChapters}.`;
      }
    }
    if (message.trim().length < 15) {
      next.message = 'Write at least 15 characters so your reflection can be read thoughtfully.';
    } else if (message.trim().length > 4000) {
      next.message = 'Keep your message under 4,000 characters.';
    }
    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'submitting') return;

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setStatus('idle');
      setStatusMessage('');
      return;
    }

    setStatus('submitting');
    setStatusMessage('');

    const payload = {
      readerName: readerName.trim(),
      email: email.trim() || undefined,
      title: title.trim() || undefined,
      rating: rating >= 1 && rating <= 5 ? rating : undefined,
      category,
      chapter: chapter.trim() ? Number(chapter.trim()) : undefined,
      message: message.trim(),
      website,
      elapsedMs: Date.now() - mountedAtRef.current,
      submissionId: submissionKeyRef.current,
    };

    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      let body: { ok?: boolean; message?: string; error?: string } = {};
      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        body = (await response.json()) as { ok?: boolean; message?: string; error?: string };
      }

      if (!response.ok || body.ok !== true) {
        setStatus('error');
        setStatusMessage(
          body.error ??
            (response.status === 404 || response.status === 405
              ? 'The review submission service is not connected in this local static preview. Deploy via Cloudflare Workers with email environment variables to enable delivery.'
              : 'Your review could not be delivered right now. Please try again later.'),
        );
        return;
      }

      trackEvent('review_submitted', { category, hasRating: rating > 0 });
      setStatus('success');
      setStatusMessage(
        body.message ??
          'Thank you. Your review has been sent to the author for private reading. It will appear here only if approved.',
      );
      setReaderName('');
      setEmail('');
      setTitle('');
      setRating(0);
      setCategory('General Review');
      setChapter('');
      setMessage('');
      mountedAtRef.current = Date.now();
      submissionKeyRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : String(Date.now());
    } catch {
      setStatus('error');
      setStatusMessage(
        'Could not reach the review submission endpoint. Your message was NOT sent—please check your connection or try again once deployed.',
      );
    }
  }

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-5 py-14 sm:px-8 md:py-20 space-y-20">
      <section aria-labelledby="reviews-heading" className="grid grid-cols-1 gap-14 lg:grid-cols-12">
        <header className="lg:col-span-5 space-y-5">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
            className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]"
          >
            Reader Dialogue
          </motion.p>
          <motion.h1
            id="reviews-heading"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05, ease: EASE_EDITORIAL }}
            className="font-display text-4xl sm:text-6xl font-normal uppercase tracking-[0.04em] leading-[1.02] text-[var(--text-heading)]"
          >
            Reader Reviews
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1, ease: EASE_EDITORIAL }}
            className="font-reading text-xl leading-[1.68] text-[var(--text-secondary)] max-w-[42ch]"
          >
            Every interpretation is different. Share what <em translate="no">HUMAN ERROR</em> made
            you question, reconsider, or see differently.
          </motion.p>

          <div className="border-t border-[var(--border-subtle)] pt-6 space-y-2 font-ui text-xs leading-relaxed text-[var(--text-muted)] max-w-[44ch]">
            <p className="uppercase tracking-[0.14em] text-[var(--text-secondary)]">
              Moderation &amp; Privacy
            </p>
            <p>
              Submissions are delivered privately to the author and are never published
              automatically. Optional email addresses remain strictly private and are never shown
              on this site.
            </p>
          </div>
        </header>

        <div className="lg:col-span-7 max-w-[62ch]">
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <div className="sr-only" aria-hidden="true">
              <label htmlFor={`${idPrefix}-website`}>Website</label>
              <input
                id={`${idPrefix}-website`}
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-name`}
                  className="block font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]"
                >
                  Reader name <span className="text-[var(--accent-crimson-text)]">*</span>
                </label>
                <input
                  id={`${idPrefix}-name`}
                  name="readerName"
                  type="text"
                  required
                  autoComplete="name"
                  maxLength={100}
                  value={readerName}
                  onChange={(e) => {
                    setReaderName(e.target.value);
                    if (errors.readerName) setErrors((p) => ({ ...p, readerName: undefined }));
                  }}
                  aria-invalid={Boolean(errors.readerName)}
                  aria-describedby={errors.readerName ? `${idPrefix}-name-err` : undefined}
                  className="mt-2 min-h-[46px] w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 font-ui text-sm text-[var(--text-primary)] focus:border-[var(--accent-brass)] focus:outline-none"
                />
                {errors.readerName && (
                  <p id={`${idPrefix}-name-err`} role="alert" className="mt-1.5 font-ui text-xs text-[var(--accent-crimson-text)]">
                    {errors.readerName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-email`}
                  className="block font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]"
                >
                  Email <span className="text-[var(--text-muted)]">(optional, private)</span>
                </label>
                <input
                  id={`${idPrefix}-email`}
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  maxLength={160}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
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
                htmlFor={`${idPrefix}-title`}
                className="block font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]"
              >
                Review title <span className="text-[var(--text-muted)]">(optional)</span>
              </label>
              <input
                id={`${idPrefix}-title`}
                name="title"
                type="text"
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="A brief headline for your reflection"
                className="mt-2 min-h-[46px] w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 font-ui text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-brass)] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <fieldset className="space-y-2">
                <legend className="font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]">
                  Rating <span className="text-[var(--text-muted)]">(optional)</span>
                </legend>
                <div
                  className="flex items-center gap-1 pt-1"
                  onMouseLeave={() => setHoverRating(0)}
                >
                  {[1, 2, 3, 4, 5].map((value) => {
                    const active = value <= displayedRating;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRating((prev) => (prev === value ? 0 : value))}
                        onMouseEnter={() => setHoverRating(value)}
                        aria-label={`Rate ${value} out of 5 stars`}
                        aria-pressed={rating === value}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] hover:border-[var(--accent-brass)] transition-colors press-subtle"
                      >
                        <Star
                          className={`h-4 w-4 transition-colors ${
                            active ? 'text-[var(--accent-brass)]' : 'text-[var(--text-muted)]'
                          }`}
                          fill={active ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                  {rating > 0 && (
                    <span className="ml-2 font-ui text-xs text-[var(--text-secondary)] tabular-nums">
                      {rating}/5
                    </span>
                  )}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor={`${idPrefix}-chapter`}
                  className="block font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]"
                >
                  Chapter ref <span className="text-[var(--text-muted)]">(optional, 1–115)</span>
                </label>
                <input
                  id={`${idPrefix}-chapter`}
                  name="chapter"
                  type="number"
                  min={1}
                  max={BOOK_CATALOG.totalChapters}
                  inputMode="numeric"
                  value={chapter}
                  onChange={(e) => {
                    setChapter(e.target.value);
                    if (errors.chapter) setErrors((p) => ({ ...p, chapter: undefined }));
                  }}
                  aria-invalid={Boolean(errors.chapter)}
                  aria-describedby={errors.chapter ? `${idPrefix}-chapter-err` : undefined}
                  placeholder="e.g. 14"
                  className="mt-2 min-h-[46px] w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 font-ui text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] tabular-nums focus:border-[var(--accent-brass)] focus:outline-none"
                />
                {errors.chapter && (
                  <p id={`${idPrefix}-chapter-err`} role="alert" className="mt-1.5 font-ui text-xs text-[var(--accent-crimson-text)]">
                    {errors.chapter}
                  </p>
                )}
              </div>
            </div>

            <fieldset className="space-y-2">
              <legend className="font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]">
                Review category
              </legend>
              <div className="flex flex-wrap gap-2 pt-1">
                {REVIEW_CATEGORIES.map((item) => {
                  const selected = category === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      aria-pressed={selected}
                      className={`min-h-[40px] rounded-[var(--radius-sm)] border px-3.5 font-ui text-xs tracking-[0.06em] transition-colors press-subtle ${
                        selected
                          ? 'border-[var(--accent-brass)] bg-[var(--accent-brass)]/14 text-[var(--text-heading)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-heading)]'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label
                htmlFor={`${idPrefix}-message`}
                className="block font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]"
              >
                Review message <span className="text-[var(--accent-crimson-text)]">*</span>
              </label>
              <textarea
                id={`${idPrefix}-message`}
                name="message"
                rows={6}
                required
                maxLength={4000}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
                }}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? `${idPrefix}-message-err` : undefined}
                placeholder="Write honestly—what lingered, what you disagreed with, or what you noticed."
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
              disabled={status === 'submitting'}
              className="inline-flex min-h-[48px] items-center rounded-[var(--radius-sm)] bg-[var(--he-ivory-200)] px-7 font-ui text-xs font-medium tracking-[0.14em] uppercase text-[var(--he-obsidian-950)] hover:bg-[var(--he-ivory-100)] disabled:opacity-50 transition-colors press-subtle"
            >
              {status === 'submitting' ? 'Sending review…' : 'Submit Review'}
            </button>

            {statusMessage && (
              <p
                role={status === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`rounded-[var(--radius-sm)] border px-4 py-3 font-ui text-xs leading-relaxed ${
                  status === 'error'
                    ? 'border-[var(--accent-crimson)]/50 bg-[var(--bg-surface)] text-[var(--accent-crimson-text)]'
                    : 'border-[var(--accent-teal)]/50 bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                {statusMessage}
              </p>
            )}
          </form>
        </div>
      </section>

      <section aria-labelledby="approved-reviews-heading" className="border-t border-[var(--border-subtle)] pt-14">
        <Reveal>
          <div className="space-y-2 pb-10">
            <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-teal-text)]">
              Published Reflections
            </p>
            <h2
              id="approved-reviews-heading"
              className="font-display text-3xl sm:text-4xl font-normal text-[var(--text-heading)]"
            >
              Approved Reader Reviews
            </h2>
          </div>
        </Reveal>

        {sortedReviews.length === 0 ? (
          <Reveal>
            <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 px-6 py-14 text-center space-y-4">
              <p className="font-display text-2xl sm:text-3xl font-normal text-[var(--text-heading)]">
                No published reviews yet.
              </p>
              <p className="mx-auto max-w-[48ch] font-reading text-base leading-relaxed text-[var(--text-secondary)]">
                Reader reflections appear here only after personal review and approval by the
                author. Be the first to share what stood out to you.
              </p>
              <div className="pt-2">
                <a
                  href={`#${idPrefix}-name`}
                  className="inline-flex min-h-[44px] items-center rounded-[var(--radius-sm)] border border-[var(--accent-brass)]/70 px-6 font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-heading)] hover:bg-[var(--accent-brass)]/12 transition-colors"
                >
                  Write a review
                </a>
              </div>
            </div>
          </Reveal>
        ) : (
          <ol className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {sortedReviews.map((review) => {
              const chMeta = review.chapter ? getChapterMeta(review.chapter) : null;
              return (
                <li key={review.id} className="border-l border-[var(--border-strong)] pl-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-ui text-[11px] tracking-[0.14em] uppercase text-[var(--text-muted)]">
                    <span>{review.category}</span>
                    {review.rating && (
                      <span aria-label={`Rated ${review.rating} out of 5 stars`} className="text-[var(--accent-brass)] tabular-nums">
                        {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                      </span>
                    )}
                  </div>
                  {review.title && (
                    <h3 className="font-display text-2xl text-[var(--text-heading)]">{review.title}</h3>
                  )}
                  <p className="font-reading text-base leading-[1.74] text-[var(--text-primary)] whitespace-pre-line">
                    {review.message}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-ui text-xs text-[var(--text-muted)]">
                    <span className="text-[var(--text-secondary)]">{review.readerName}</span>
                    {chMeta && (
                      <Link
                        to={`/read/${chMeta.number}`}
                        className="text-[var(--accent-brass)] hover:text-[var(--text-heading)]"
                      >
                        Ch.&nbsp;{chMeta.number}: {chMeta.title}
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
