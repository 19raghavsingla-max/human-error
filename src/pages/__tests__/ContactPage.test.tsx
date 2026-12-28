import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { ContactPage } from '../ContactPage';

describe('ContactPage', () => {
  it('validates required fields and chapter reference bounds', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/contact?category=correction']}>
        <ContactPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: 'Correction Report' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.type(screen.getByLabelText(/chapter reference/i), '999');
    await user.click(screen.getByRole('button', { name: /prepare local draft/i }));

    const alerts = screen.getAllByRole('alert');
    expect(alerts.length).toBe(4);
  });

  it('produces a local copyable draft when endpoint is unconfigured', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/contact']}>
        <ContactPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/your name/i), 'Reader One');
    await user.type(screen.getByLabelText(/return email/i), 'reader@example.com');
    await user.type(screen.getByLabelText(/chapter reference/i), '14');
    await user.type(
      screen.getByLabelText(/message/i),
      'Spotted a minor spacing issue in the first paragraph.',
    );
    await user.click(screen.getByRole('button', { name: /prepare local draft/i }));

    expect(screen.getByRole('status')).toHaveTextContent(/not enabled in private preview/i);
    expect(screen.getByText(/Prepared draft \(local only\)/i)).toBeInTheDocument();
  });
});
