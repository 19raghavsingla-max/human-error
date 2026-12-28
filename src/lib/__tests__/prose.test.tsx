import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { renderRichParagraph } from '../prose';

describe('renderRichParagraph', () => {
  it('renders italics and footnote reference links safely', () => {
    render(
      <MemoryRouter>
        <p>{renderRichParagraph('Consider *identity-protective reasoning*[^1] closely.', 0)}</p>
      </MemoryRouter>,
    );

    expect(screen.getByText('identity-protective reasoning').tagName).toBe('EM');
    const link = screen.getByRole('link', { name: 'Reference note 1' });
    expect(link).toHaveAttribute('href', '/references#ref-1');
  });

  it('does not inject raw HTML tags', () => {
    const { container } = render(
      <MemoryRouter>
        <p>{renderRichParagraph('<script>alert(1)</script> plain text', 1)}</p>
      </MemoryRouter>,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain('<script>alert(1)</script>');
  });
});
