/**
 * Optional public configuration sourced strictly from Vite client env vars.
 * Never store secrets or private credentials in VITE_* variables.
 */
function sanitizeHttpUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const SITE_CONFIG = {
  supportPaymentUrl: sanitizeHttpUrl(import.meta.env.VITE_SUPPORT_PAYMENT_URL),
  supportProviderName: (import.meta.env.VITE_SUPPORT_PROVIDER_NAME ?? '').trim() || null,
  contactEndpoint: sanitizeHttpUrl(import.meta.env.VITE_CONTACT_ENDPOINT),
  newsletterEndpoint: sanitizeHttpUrl(import.meta.env.VITE_NEWSLETTER_ENDPOINT),
} as const;
