import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { ReviewsPage } from '../ReviewsPage';

describe('ReviewsPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows exact intro and honest empty state with zero fake reviews', () => {
    render(
      <MemoryRouter>
        <ReviewsPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: /reader reviews/i })).toBeInTheDocument();
    expect(
      screen.getByText(/Every interpretation is different\. Share what/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/no published reviews yet/i)).toBeInTheDocument();
  });

  it('validates required fields, optional email, and chapter bounds 1-115', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ReviewsPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/email/i), 'bad-email');
    await user.type(screen.getByLabelText(/chapter ref/i), '200');
    await user.click(screen.getByRole('button', { name: /submit review/i }));

    expect(screen.getAllByRole('alert')).toHaveLength(4);
  });

  it('reports honest error when backend returns failure (never fakes success)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 503,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        ok: false,
        error: 'Email notifications are not yet configured on this deployment.',
      }),
    } as Response);

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ReviewsPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/reader name/i), 'Ananya Sharma');
    await user.click(screen.getByRole('button', { name: 'Rate 5 out of 5 stars' }));
    await user.click(screen.getByRole('button', { name: 'Favourite Chapter' }));
    await user.type(screen.getByLabelText(/chapter ref/i), '14');
    await user.type(
      screen.getByLabelText(/review message/i),
      'This chapter clarified how quickly defensive explanations harden into identity.',
    );
    await user.click(screen.getByRole('button', { name: /submit review/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /not yet configured on this deployment/i,
    );
  });

  it('shows success confirmation and resets form when API succeeds', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        ok: true,
        message: 'Delivered privately to the author.',
      }),
    } as Response);

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ReviewsPage />
      </MemoryRouter>,
    );

    const nameInput = screen.getByLabelText(/reader name/i);
    await user.type(nameInput, 'Kabir Mehta');
    await user.type(
      screen.getByLabelText(/review message/i),
      'Quietly devastating examination of memory and self-justification.',
    );
    await user.click(screen.getByRole('button', { name: /submit review/i }));

    expect(await screen.findByRole('status')).toHaveTextContent(/delivered privately/i);
    expect(nameInput).toHaveValue('');
  });
});
