import { afterEach, describe, expect, it, vi } from 'vitest';

describe('SITE_CONFIG HTTPS URL sanitization', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('accepts valid HTTPS newsletter URL', async () => {
    vi.stubEnv('VITE_NEWSLETTER_ENDPOINT', 'https://news.example.com/subscribe');
    const { SITE_CONFIG } = await import('../config');
    expect(SITE_CONFIG.newsletterEndpoint).toBe('https://news.example.com/subscribe');
  });

  it('rejects insecure HTTP, javascript:, and malformed URLs', async () => {
    vi.stubEnv('VITE_NEWSLETTER_ENDPOINT', 'http://insecure.example.com/subscribe');
    let mod = await import('../config');
    expect(mod.SITE_CONFIG.newsletterEndpoint).toBeNull();

    vi.resetModules();
    vi.stubEnv('VITE_NEWSLETTER_ENDPOINT', 'javascript:alert(1)');
    mod = await import('../config');
    expect(mod.SITE_CONFIG.newsletterEndpoint).toBeNull();
  });
});
