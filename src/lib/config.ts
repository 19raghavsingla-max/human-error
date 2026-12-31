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

function sanitizeCfToken(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return /^[a-f0-9]{16,64}$/i.test(trimmed) ? trimmed : null;
}

function sanitizeGa4Id(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().toUpperCase();
  return /^G-[A-Z0-9]{6,16}$/.test(trimmed) ? trimmed : null;
}

const authorProfiles = {
  goodreads: sanitizeHttpUrl(import.meta.env.VITE_GOODREADS_URL),
  linkedin: sanitizeHttpUrl(import.meta.env.VITE_LINKEDIN_URL),
  instagram: sanitizeHttpUrl(import.meta.env.VITE_INSTAGRAM_URL),
} as const;

const bookListings = {
  amazon: sanitizeHttpUrl(import.meta.env.VITE_AMAZON_URL),
  googleBooks: sanitizeHttpUrl(import.meta.env.VITE_GOOGLE_BOOKS_URL),
  goodreads: authorProfiles.goodreads,
} as const;

export const SITE_CONFIG = {
  newsletterEndpoint: sanitizeHttpUrl(import.meta.env.VITE_NEWSLETTER_ENDPOINT),
  cfWebAnalyticsToken: sanitizeCfToken(import.meta.env.VITE_CF_WEB_ANALYTICS_TOKEN),
  ga4MeasurementId: sanitizeGa4Id(import.meta.env.VITE_GA4_MEASUREMENT_ID),
  authorProfiles,
  bookListings,
} as const;

export function getVerifiedAuthorSameAs(): string[] {
  return Object.values(SITE_CONFIG.authorProfiles).filter(
    (url): url is string => typeof url === 'string' && url.length > 0,
  );
}

export function getVerifiedBookSameAs(): string[] {
  return Object.values(SITE_CONFIG.bookListings).filter(
    (url): url is string => typeof url === 'string' && url.length > 0,
  );
}
