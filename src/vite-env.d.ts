/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NEWSLETTER_ENDPOINT?: string;
  readonly VITE_CF_WEB_ANALYTICS_TOKEN?: string;
  readonly VITE_GA4_MEASUREMENT_ID?: string;
  readonly VITE_GOODREADS_URL?: string;
  readonly VITE_LINKEDIN_URL?: string;
  readonly VITE_INSTAGRAM_URL?: string;
  readonly VITE_AMAZON_URL?: string;
  readonly VITE_GOOGLE_BOOKS_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
