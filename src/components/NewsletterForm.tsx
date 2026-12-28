import { useId, useState, type FormEvent } from 'react';
import { SITE_CONFIG } from '../lib/config';

type SubmitState = 'idle' | 'submitting' | 'success' | 'error' | 'unconfigured';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function NewsletterForm() {
  const inputId = useId();
  const errorId = useId();
  const statusId = useId();

  const [email, setEmail] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  const isConfigured = Boolean(SITE_CONFIG.newsletterEndpoint);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();

    if (!trimmed) {
      setValidationError('Enter an email address to receive edition notices.');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setValidationError('Enter a valid email address.');
      return;
    }
    setValidationError(null);

    if (!SITE_CONFIG.newsletterEndpoint) {
      setSubmitState('unconfigured');
      setStatusMessage(
        'Newsletter delivery is not active during private preview. No email address was transmitted or stored.',
      );
      return;
    }

    setSubmitState('submitting');
    setStatusMessage('');

    try {
      const response = await fetch(SITE_CONFIG.newsletterEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: trimmed, source: 'human-error-website' }),
      });
      if (!response.ok) {
        throw new Error('Request rejected');
      }
      setSubmitState('success');
      setEmail('');
      setStatusMessage('Thank you. Your address has been submitted for publication notices.');
    } catch {
      setSubmitState('error');
      setStatusMessage(
        'Could not reach the newsletter service right now. Please try again later.',
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 max-w-md">
      <div>
        <label
          htmlFor={inputId}
          className="block font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)]"
        >
          Email address
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id={inputId}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (validationError) setValidationError(null);
              if (submitState !== 'idle') setSubmitState('idle');
            }}
            placeholder="reader@example.com"
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? errorId : statusMessage ? statusId : undefined}
            className="min-h-[48px] flex-1 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 font-ui text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-brass)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitState === 'submitting'}
            className="min-h-[48px] rounded-[var(--radius-sm)] border border-[var(--accent-brass)]/70 bg-transparent px-6 font-ui text-xs font-medium tracking-[0.14em] uppercase text-[var(--text-heading)] hover:bg-[var(--accent-brass)]/12 disabled:opacity-50 transition-colors press-subtle whitespace-nowrap"
          >
            {submitState === 'submitting' ? 'Sending…' : 'Notify me'}
          </button>
        </div>
      </div>

      {validationError && (
        <p id={errorId} role="alert" className="font-ui text-xs text-[var(--accent-crimson-text)]">
          {validationError}
        </p>
      )}

      {statusMessage && (
        <p
          id={statusId}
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

      {!statusMessage && !validationError && (
        <p className="font-ui text-xs leading-relaxed text-[var(--text-muted)]">
          {isConfigured
            ? 'Occasional notices when new chapters or editions are approved. No third-party marketing.'
            : 'Subscription endpoint pending public release. No addresses are stored in private preview.'}
        </p>
      )}
    </form>
  );
}
