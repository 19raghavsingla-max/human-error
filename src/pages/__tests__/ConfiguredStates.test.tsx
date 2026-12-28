import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

describe('Configured external integration states', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('renders SupportPage external HTTPS link safely when configured', async () => {
    vi.stubEnv('VITE_SUPPORT_PAYMENT_URL', 'https://payments.example.com/support');
    vi.stubEnv('VITE_SUPPORT_PROVIDER_NAME', 'Example Pay');
    const { SupportPage } = await import('../SupportPage');

    render(
      <MemoryRouter>
        <SupportPage />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: /continue to example pay/i });
    expect(link).toHaveAttribute('href', 'https://payments.example.com/support');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('handles NewsletterForm HTTPS POST success and network error states', async () => {
    vi.stubEnv('VITE_NEWSLETTER_ENDPOINT', 'https://news.example.com/subscribe');
    const { NewsletterForm } = await import('../../components/NewsletterForm');
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true } as Response)
      .mockRejectedValueOnce(new Error('Network down'));

    const user = userEvent.setup();
    render(<NewsletterForm />);

    await user.type(screen.getByLabelText(/email address/i), 'reader@example.com');
    await user.click(screen.getByRole('button', { name: /notify me/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/submitted for publication notices/i);

    await user.type(screen.getByLabelText(/email address/i), 'reader2@example.com');
    await user.click(screen.getByRole('button', { name: /notify me/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/could not reach the newsletter service/i);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
