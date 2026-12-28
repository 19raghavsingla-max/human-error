# HUMAN ERROR — Independent Literary Publication Website

Official website and digital reading edition for **HUMAN ERROR**, a philosophical nonfiction book by **Raghav Singla** (6 parts, 115 chapters, 330 print pages, Final Proof Edition v5.0).

> *The mind is the instrument through which reality is understood—and sometimes one of the obstacles to understanding it.*

## Safety & Privacy First

This repository defaults strictly to **`PRIVATE_PREVIEW`** mode.

- Unpublished chapter prose lives exclusively inside `private-manuscript/manuscript.json` (gitignored).
- `src/generated/chapter-content.ts` and `src/generated/publication-meta.ts` are auto-generated at build time and gitignored.
- In `PRIVATE_PREVIEW` mode, `dist/` contains **zero** chapter prose, **zero** source maps (`sourcemap: false`), `robots.txt` (`Disallow: /`), empty `sitemap.xml`, and `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` in `public/_headers`.
- No analytics scripts, advertising trackers, or third-party font CDNs are used. Typography (`Cormorant Garamond`, `Newsreader`, `Inter`) is self-hosted via `@fontsource-variable/*`.
- Reading preferences, scroll progress, and bookmarks remain strictly in the reader's browser (`localStorage`).

## Pages Implemented

| Route | Page | Purpose |
|---|---|---|
| `/` | Home | Cinematic opening, approved cover artwork, epigraph, premise, six-part overview, author & support summary, newsletter notice |
| `/about` | About the Book | Edition metadata, complete *A Note Before Reading* (p. 4), and six-part progression |
| `/read` | Contents & Library | All 115 chapters grouped by 6 parts, resume prompt, bookmarks, part filters, and title search synced to URL |
| `/part/:partNumber` | Part Exploration | Dedicated view for Parts I–VI with verified part intros, chapter list, and adjacent part navigation |
| `/read/:chapterNumber` | Chapter Reader | Distraction-free reading surface, Obsidian / Archival Paper themes, text size & line width controls, bookmarks, TOC drawer, scroll progress, keyboard navigation (`←` / `→`), footnotes, and publication-mode gating |
| `/author` | About the Author | Verified manuscript biography (p. 330) only |
| `/references` | Notes & References | Seven verified primary citations (p. 329) with chapter backlinks and verified DOIs |
| `/support` | Support HUMAN ERROR | Voluntary reader-support page (configurable HTTPS provider link; shows pending-author state when unset) |
| `/contact` | Contact & Corrections | Accessible validated form including Correction Reports and chapter reference (1–115); local copyable draft mode when endpoint is unset |

## Tech Stack

- **React 19**, **TypeScript 5.8** (strict), **Vite 6**
- **React Router 7** (declarative mode)
- **Tailwind CSS v4** (`@tailwindcss/vite`) with a 3-layer CSS custom property token system (`src/styles/tokens.css`)
- **Self-hosted Variable Fonts**: `@fontsource-variable/cormorant-garamond`, `@fontsource-variable/newsreader`, `@fontsource-variable/inter`
- **Lucide React** icons
- **Vitest 3** + Testing Library + jsdom + **Playwright** (system Chrome)
- **Cloudflare Workers Static Assets** (`wrangler.jsonc`) with Pages `_redirects` compatibility

## Common Commands

```bash
# Install dependencies
npm install

# Run local private preview (default, zero chapter prose bundled)
npm run dev

# Run local full reading mode (requires local private-manuscript/manuscript.json)
npm run dev:full

# Build default private preview & verify zero leaks
npm run build:preview
npm run audit:publication

# Build with approved excerpts only (Chapters 1–3)
npm run build:excerpts

# Build full book locally for QA ONLY (do not deploy without explicit author approval)
npm run build:full-local

# Typecheck, lint, unit tests with coverage, and E2E tests
npm run typecheck
npm run lint
npm run test:coverage
npm run test:e2e
```

## Project Structure

```text
├── private-manuscript/       # GITIGNORED — extracted full prose JSON
├── public/                   # Favicon, OG image, generated robots/sitemap/_headers/_redirects
├── scripts/
│   ├── extract-from-pdfs.py  # Extracts verified metadata, cover crops & private prose from PDFs
│   ├── prepare-content.mjs   # Enforces publication mode & generates SEO/security files
│   └── verify-publication-safety.mjs # Sentinel leak & header verification against dist/
├── src/
│   ├── assets/               # Approved front cover WebP (900w & 480w)
│   ├── components/           # Layout, Header, Footer, ErrorBoundary, AstrolabeMotif, NewsletterForm, Reveal
│   ├── context/              # ReaderContext (prefs, progress, bookmarks)
│   ├── data/catalog.json     # PUBLIC metadata only (no prose)
│   ├── generated/            # GITIGNORED — mode-gated generated modules
│   ├── lib/                  # catalog, storage, config, safe JSX prose parser
│   ├── pages/                # All 9 publication pages + NotFoundPage
│   ├── styles/               # tokens.css & index.css
│   └── types/                # TypeScript domain models
├── tests/e2e/                # Playwright QA & visual screenshot suite
├── DEPLOYMENT.md             # Deployment, mode switching, Cloudflare Access, custom domain guide
└── wrangler.jsonc            # Cloudflare Workers Static Assets configuration
```

## Documentation

See [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment checklists, publication-mode transition procedures, Cloudflare Access setup, and environment variable documentation.
