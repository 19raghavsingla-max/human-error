/**
 * Optional public configuration sourced strictly from Vite client env vars.
 * Never store secrets, API keys, or private email addresses in VITE_* variables.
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
  newsletterEndpoint: sanitizeHttpUrl(import.meta.env.VITE_NEWSLETTER_ENDPOINT),
} as const;
