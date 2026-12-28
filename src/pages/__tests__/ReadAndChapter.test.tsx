import { describe, expect, it } from 'vitest';
import { render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ReaderProvider } from '../../context/ReaderContext';
import { ReadPage } from '../ReadPage';
import { ChapterPage } from '../ChapterPage';

function renderWithRoutes(initialPath: string) {
  return render(
    <ReaderProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/read" element={<ReadPage />} />
          <Route path="/read/:chapterNumber" element={<ChapterPage />} />
        </Routes>
      </MemoryRouter>
    </ReaderProvider>,
  );
}

describe('ReadPage and ChapterPage', () => {
  it('filters 115 chapters by part and search query', async () => {
    const user = userEvent.setup();
    renderWithRoutes('/read');

    expect(screen.getByText(/showing 115 of 115 chapters/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Part VI' }));
    expect(screen.getByText(/showing 10 of 115 chapters/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All Parts' }));
    await user.type(screen.getByLabelText(/filter chapter titles/i), 'Same Event');
    expect(screen.getByText(/showing 1 of 115 chapters/i)).toBeInTheDocument();
  });

  it('toggles bookmark, switches theme/size/width, and opens TOC drawer in ChapterPage', async () => {
    const user = userEvent.setup();
    renderWithRoutes('/read/4');

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'When the Truth Becomes Difficult to Accept',
    );
    expect(screen.queryByText(/withheld from the public bundle/i)).not.toBeInTheDocument();

    const bookmarkBtn = screen.getByRole('button', { name: 'Bookmark this chapter' });
    await user.click(bookmarkBtn);
    expect(screen.getByRole('button', { name: 'Remove bookmark' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: /display settings/i }));
    await user.click(screen.getByRole('button', { name: 'Paper' }));
    await user.click(screen.getByRole('button', { name: 'Large' }));
    await user.click(screen.getByRole('button', { name: 'Wide' }));
    expect(screen.getByRole('button', { name: 'Paper' })).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: /contents/i }));
    expect(screen.getByRole('dialog', { name: 'Table of contents' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitForElementToBeRemoved(() =>
      screen.queryByRole('dialog', { name: 'Table of contents' }),
    );
  });
});
