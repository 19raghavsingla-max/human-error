import { SITE_CONFIG } from './config';

export type AnalyticsEventName =
  | 'page_view'
  | 'book_info_view'
  | 'book_preview_click'
  | 'chapter_read_start'
  | 'testimonials_view'
  | 'review_submitted'
  | 'external_link_click'
  | 'chapter_share';

export type AnalyticsProps = Record<string, string | number | boolean | undefined>;

const CONSENT_STORAGE_KEY = 'human-error:analytics-consent';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let initialized = false;

function isDoNotTrackEnabled(): boolean {
  if (typeof navigator === 'undefined') return true;
  const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
  if (gpc === true) return true;
  const dnt = navigator.doNotTrack;
  return dnt === '1' || dnt === 'yes';
}

export function hasAnalyticsConsent(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(CONSENT_STORAGE_KEY) === 'granted';
  } catch {
    return false;
  }
}

export function initAnalytics(): void {
  if (initialized || typeof document === 'undefined' || isDoNotTrackEnabled()) return;
  initialized = true;

  // 1. Cloudflare Web Analytics (free, cookieless, privacy-first) — active only when token is configured.
  const cfToken = SITE_CONFIG.cfWebAnalyticsToken;
  if (cfToken && !document.getElementById('cf-web-analytics-beacon')) {
    const script = document.createElement('script');
    script.id = 'cf-web-analytics-beacon';
    script.defer = true;
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.setAttribute('data-cf-beacon', JSON.stringify({ token: cfToken }));
    document.head.appendChild(script);
  }

  // 2. Optional GA4 — loaded strictly when configured AND explicit reader consent is stored.
  const ga4Id = SITE_CONFIG.ga4MeasurementId;
  if (ga4Id && hasAnalyticsConsent() && !document.getElementById('ga4-gtag-script')) {
    window.dataLayer = window.dataLayer ?? [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', ga4Id, {
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      send_page_view: false,
    });

    const script = document.createElement('script');
    script.id = 'ga4-gtag-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
    document.head.appendChild(script);
  }
}

/**
 * Sends non-PII event telemetry only if an explicitly configured provider is active.
 * Never pass names, emails, IP addresses, or free-form review text.
 */
export function trackEvent(name: AnalyticsEventName, props?: AnalyticsProps): void {
  if (typeof window === 'undefined' || isDoNotTrackEnabled()) return;
  if (typeof window.gtag === 'function' && SITE_CONFIG.ga4MeasurementId && hasAnalyticsConsent()) {
    window.gtag('event', name, props ?? {});
  }
}

export function trackPageView(pathname: string): void {
  trackEvent('page_view', {
    page_path: pathname,
    page_title: typeof document !== 'undefined' ? document.title : '',
  });
}

export function resetAnalyticsForTests(): void {
  initialized = false;
}
