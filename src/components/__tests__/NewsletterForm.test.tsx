import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NewsletterForm } from '../NewsletterForm';

describe('NewsletterForm', () => {
  it('validates empty and malformed emails', async () => {
    const user = userEvent.setup();
    render(<NewsletterForm />);

    await user.click(screen.getByRole('button', { name: /notify me/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/enter an email address/i);

    const input = screen.getByLabelText(/email address/i);
    await user.type(input, 'not-an-email');
    await user.click(screen.getByRole('button', { name: /notify me/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);
  });

  it('does not transmit email when endpoint is unconfigured in private preview', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const user = userEvent.setup();
    render(<NewsletterForm />);

    await user.type(screen.getByLabelText(/email address/i), 'reader@example.com');
    await user.click(screen.getByRole('button', { name: /notify me/i }));

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent(/not active during private preview/i);
  });
});
