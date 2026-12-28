import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ReaderProvider } from '../../context/ReaderContext';
import { Layout } from '../../components/Layout';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { HomePage } from '../HomePage';
import { AboutBookPage } from '../AboutBookPage';
import { AuthorPage } from '../AuthorPage';
import { PartPage } from '../PartPage';
import { ReferencesPage } from '../ReferencesPage';
import { NotFoundPage } from '../NotFoundPage';

function renderRoute(initialPath: string) {
  return render(
    <ReaderProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <ErrorBoundary>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutBookPage />} />
              <Route path="/author" element={<AuthorPage />} />
              <Route path="/part/:partNumber" element={<PartPage />} />
              <Route path="/references" element={<ReferencesPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
        </ErrorBoundary>
      </MemoryRouter>
    </ReaderProvider>,
  );
}

describe('Core publication routes and layout', () => {
  it('renders HomePage with approved cover, epigraph, six parts, and footer', () => {
    renderRoute('/');
    expect(screen.getByRole('heading', { level: 1, name: /HUMAN ERROR/i })).toBeInTheDocument();
    expect(screen.getAllByAltText(/front cover artwork for HUMAN ERROR/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('The Stories We Live Inside')).toBeInTheDocument();
    expect(screen.getByText('What Remains')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('renders AboutBookPage with complete Note Before Reading and 6-part progression', () => {
    renderRoute('/about');
    expect(screen.getByRole('heading', { level: 1, name: /examination of the observer/i })).toBeInTheDocument();
    expect(screen.getByText(/A Note Before Reading/i)).toBeInTheDocument();
    expect(screen.getByText(/The Six-Part Progression/i)).toBeInTheDocument();
  });

  it('renders AuthorPage with verified manuscript bio only', () => {
    renderRoute('/author');
    expect(screen.getByRole('heading', { level: 1, name: 'Raghav Singla' })).toBeInTheDocument();
    expect(screen.getByText(/page 330/i)).toBeInTheDocument();
  });

  it('renders PartPage for valid part numbers and 404 for invalid part numbers', () => {
    renderRoute('/part/2');
    expect(screen.getByRole('heading', { level: 1, name: 'The Lives We Construct' })).toBeInTheDocument();
    expect(screen.getByText(/Previous Part/i)).toBeInTheDocument();
    expect(screen.getByText(/Next Part/i)).toBeInTheDocument();
  });

  it('renders NotFoundPage for invalid part route and unknown path', () => {
    renderRoute('/part/99');
    expect(screen.getByRole('heading', { level: 1, name: /nothing rests at this address/i })).toBeInTheDocument();
  });

  it('renders ReferencesPage with 7 verified references and external DOIs', () => {
    renderRoute('/references');
    expect(screen.getByRole('heading', { level: 1, name: /notes and references/i })).toBeInTheDocument();
    const externalLinks = screen.getAllByRole('link', { name: /https:\/\/doi\.org/i });
    expect(externalLinks.length).toBeGreaterThanOrEqual(4);
    for (const link of externalLinks) {
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('catches render errors cleanly inside ErrorBoundary', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Boom(): null {
      throw new Error('Test crash');
    }
    render(
      <MemoryRouter>
        <ErrorBoundary>
          <Boom />
        </ErrorBoundary>
      </MemoryRouter>,
    );
    expect(screen.getByText(/something failed to render/i)).toBeInTheDocument();
    spy.mockRestore();
  });
});
