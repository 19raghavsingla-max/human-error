import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { ReaderProvider } from './context/ReaderContext';
import { initAnalytics, trackPageView } from './lib/analytics';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { PageTransition } from './components/PageTransition';
import { HomePage } from './pages/HomePage';
import { AboutBookPage } from './pages/AboutBookPage';
import { ReadPage } from './pages/ReadPage';
import { PartPage } from './pages/PartPage';
import { ChapterPage } from './pages/ChapterPage';
import { AuthorPage } from './pages/AuthorPage';
import { ReferencesPage } from './pages/ReferencesPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { NotFoundPage } from './pages/NotFoundPage';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageTransition><HomePage /></PageTransition>} />
        <Route path="/about" element={<PageTransition><AboutBookPage /></PageTransition>} />
        <Route path="/read" element={<PageTransition><ReadPage /></PageTransition>} />
        <Route path="/read/:chapterNumber" element={<PageTransition><ChapterPage /></PageTransition>} />
        <Route path="/part/:partNumber" element={<PageTransition><PartPage /></PageTransition>} />
        <Route path="/author" element={<PageTransition><AuthorPage /></PageTransition>} />
        <Route path="/references" element={<PageTransition><ReferencesPage /></PageTransition>} />
        <Route path="/reviews" element={<PageTransition><ReviewsPage /></PageTransition>} />
        <Route path="/support" element={<Navigate to="/reviews" replace />} />
        <Route path="/contact" element={<Navigate to="/reviews" replace />} />
        <Route path="*" element={<PageTransition><NotFoundPage /></PageTransition>} />
      </Routes>
    </AnimatePresence>
  );
}

function AnalyticsTracker() {
  const { pathname } = useLocation();

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    trackPageView(pathname);
  }, [pathname]);

  return null;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ReaderProvider>
        <BrowserRouter>
          <AnalyticsTracker />
          <ErrorBoundary>
            <Layout>
              <AnimatedRoutes />
            </Layout>
          </ErrorBoundary>
        </BrowserRouter>
      </ReaderProvider>
    </MotionConfig>
  );
}
