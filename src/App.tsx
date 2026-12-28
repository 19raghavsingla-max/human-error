import { BrowserRouter, Route, Routes } from 'react-router';
import { ReaderProvider } from './context/ReaderContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { AboutBookPage } from './pages/AboutBookPage';
import { ReadPage } from './pages/ReadPage';
import { PartPage } from './pages/PartPage';
import { ChapterPage } from './pages/ChapterPage';
import { AuthorPage } from './pages/AuthorPage';
import { ReferencesPage } from './pages/ReferencesPage';
import { SupportPage } from './pages/SupportPage';
import { ContactPage } from './pages/ContactPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <ReaderProvider>
      <BrowserRouter>
        <ErrorBoundary>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutBookPage />} />
              <Route path="/read" element={<ReadPage />} />
              <Route path="/read/:chapterNumber" element={<ChapterPage />} />
              <Route path="/part/:partNumber" element={<PartPage />} />
              <Route path="/author" element={<AuthorPage />} />
              <Route path="/references" element={<ReferencesPage />} />
              <Route path="/support" element={<SupportPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
        </ErrorBoundary>
      </BrowserRouter>
    </ReaderProvider>
  );
}
