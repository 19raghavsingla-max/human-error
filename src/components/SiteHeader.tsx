import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { IS_PRIVATE_PREVIEW, PUBLICATION_MODE } from '../lib/catalog';
import { TRANSITION_DRAWER, EASE_EDITORIAL } from '../lib/motion';

const NAV_ITEMS = [
  { to: '/about', label: 'The Book' },
  { to: '/read', label: 'Explore' },
  { to: '/author', label: 'About' },
  { to: '/references', label: 'References' },
  { to: '/support', label: 'Support' },
  { to: '/contact', label: 'Contact' },
] as const;

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <header
      className={`sticky top-0 z-30 border-b bg-[var(--bg-canvas)] ${
        scrolled ? 'border-[var(--border-subtle)]' : 'border-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[var(--container-max)] items-center justify-between px-5 sm:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/"
            className="font-display text-xl tracking-[0.18em] text-[var(--text-heading)] whitespace-nowrap uppercase press-subtle"
          >
            <span translate="no">Human Error</span>
          </Link>
          {IS_PRIVATE_PREVIEW ? (
            <span
              className="hidden lg:inline-block whitespace-nowrap border-l border-[var(--border-strong)] pl-3 font-ui text-[10px] tracking-[0.16em] uppercase text-[var(--accent-brass)]"
              title="Private preview mode — unpublished manuscript text is excluded."
            >
              Private Preview
            </span>
          ) : PUBLICATION_MODE === 'PUBLIC_EXCERPTS' ? (
            <span
              className="hidden lg:inline-block whitespace-nowrap border-l border-[var(--border-strong)] pl-3 font-ui text-[10px] tracking-[0.16em] uppercase text-[var(--accent-teal-text)]"
              title="Public Excerpts Edition — Chapters 1–3 open; remaining chapters withheld pending author approval."
            >
              Public Excerpts
            </span>
          ) : null}
        </div>

        {/* Desktop navigation with unified animated active indicator */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-5 lg:gap-7 shrink-0">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative whitespace-nowrap font-ui text-[13px] tracking-[0.06em] transition-colors duration-200 py-1.5 ${
                  isActive
                    ? 'text-[var(--text-heading)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-rule"
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-px bg-[var(--accent-crimson)]"
                      transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Mobile menu trigger */}
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label="Open navigation menu"
          className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[var(--text-primary)] press-subtle"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Animated Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            id="mobile-navigation-drawer"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="absolute inset-0 bg-[var(--bg-scrim)]"
              onClick={() => {
                setMobileOpen(false);
                menuButtonRef.current?.focus();
              }}
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={TRANSITION_DRAWER}
              className="absolute inset-y-0 right-0 flex w-[min(86vw,22rem)] flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-5 overflow-y-auto overscroll-contain"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                <span className="font-display text-lg tracking-[0.18em] uppercase text-[var(--text-heading)]" translate="no">
                  Human Error
                </span>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    menuButtonRef.current?.focus();
                  }}
                  aria-label="Close navigation menu"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[var(--text-primary)] press-subtle"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {IS_PRIVATE_PREVIEW ? (
                <p className="mt-4 font-ui text-[11px] tracking-[0.14em] uppercase text-[var(--accent-brass)]">
                  Private Preview · Manuscript Protected
                </p>
              ) : PUBLICATION_MODE === 'PUBLIC_EXCERPTS' ? (
                <p className="mt-4 font-ui text-[11px] tracking-[0.14em] uppercase text-[var(--accent-teal-text)]">
                  Public Excerpts · Chapters 1–3 Open
                </p>
              ) : null}

              <nav aria-label="Mobile" className="mt-6 flex flex-col gap-1">
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `min-h-[48px] flex items-center border-b border-[var(--border-subtle)]/60 font-display text-2xl tracking-[0.04em] ${
                      isActive ? 'text-[var(--accent-crimson-text)]' : 'text-[var(--text-primary)]'
                    }`
                  }
                >
                  Home
                </NavLink>
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `min-h-[48px] flex items-center border-b border-[var(--border-subtle)]/60 font-display text-2xl tracking-[0.04em] ${
                        isActive ? 'text-[var(--accent-crimson-text)]' : 'text-[var(--text-primary)]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>

              <div className="mt-auto pt-8">
                <p className="font-ui text-xs text-[var(--text-muted)]">
                  A philosophical nonfiction work by Raghav Singla.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
