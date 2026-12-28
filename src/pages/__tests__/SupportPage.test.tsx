import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { SupportPage } from '../SupportPage';

describe('SupportPage', () => {
  it('shows pending-configuration notice without fabricating payment links', () => {
    render(
      <MemoryRouter>
        <SupportPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /keep the reading open/i })).toBeInTheDocument();
    expect(screen.getByText(/support links are not active yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /continue to/i })).not.toBeInTheDocument();
  });
});
