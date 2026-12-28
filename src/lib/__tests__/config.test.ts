import { afterEach, describe, expect, it, vi } from 'vitest';

describe('SITE_CONFIG HTTPS URL sanitization', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('accepts valid HTTPS URLs and trims provider names', async () => {
    vi.stubEnv('VITE_SUPPORT_PAYMENT_URL', 'https://payments.example.com/human-error');
    vi.stubEnv('VITE_SUPPORT_PROVIDER_NAME', '  Verified Provider  ');
    vi.stubEnv('VITE_CONTACT_ENDPOINT', 'https://contact.example.com/submit');
    vi.stubEnv('VITE_NEWSLETTER_ENDPOINT', 'https://news.example.com/subscribe');

    const { SITE_CONFIG } = await import('../config');
    expect(SITE_CONFIG.supportPaymentUrl).toBe('https://payments.example.com/human-error');
    expect(SITE_CONFIG.supportProviderName).toBe('Verified Provider');
    expect(SITE_CONFIG.contactEndpoint).toBe('https://contact.example.com/submit');
    expect(SITE_CONFIG.newsletterEndpoint).toBe('https://news.example.com/subscribe');
  });

  it('rejects insecure HTTP, javascript:, and malformed URLs', async () => {
    vi.stubEnv('VITE_SUPPORT_PAYMENT_URL', 'http://insecure.example.com/pay');
    vi.stubEnv('VITE_CONTACT_ENDPOINT', 'javascript:alert(1)');
    vi.stubEnv('VITE_NEWSLETTER_ENDPOINT', 'not-a-valid-url');

    const { SITE_CONFIG } = await import('../config');
    expect(SITE_CONFIG.supportPaymentUrl).toBeNull();
    expect(SITE_CONFIG.contactEndpoint).toBeNull();
    expect(SITE_CONFIG.newsletterEndpoint).toBeNull();
  });
});
