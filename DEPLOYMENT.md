# HUMAN ERROR — Deployment & Operations Guide

> **Mandatory default:** Keep `PUBLICATION_MODE=PRIVATE_PREVIEW` until the author explicitly approves switching to `PUBLIC_EXCERPTS` or `FULL_PUBLICATION`. Never deploy `private-manuscript/` or source maps.

---

## 1. Local Setup & Development

### Requirements
- Node.js 22+ (tested on Node v24.19.0) and npm 11+
- Google Chrome (used by Playwright E2E via `channel: 'chrome'`)
- Python via `uv` only if re-extracting source PDFs (`scripts/extract-from-pdfs.py`)

### Install & Run
```bash
npm install
npm run dev
```

`npm run dev` triggers `scripts/prepare-content.mjs` in `PRIVATE_PREVIEW` mode automatically and starts Vite at `http://localhost:5173`.

To preview all 115 chapters locally (requires `private-manuscript/manuscript.json` on disk):
```bash
npm run dev:full
```

---

## 2. Build Modes

| Command | `PUBLICATION_MODE` | Bundled Chapters | Search Indexing | Intended Use |
|---|---|---|---|---|
| `npm run build:preview` | `PRIVATE_PREVIEW` | `0` (empty object) | Disabled (`noindex`, `Disallow: /`) | Default safe build & private preview deploy |
| `npm run build:excerpts` | `PUBLIC_EXCERPTS` | Chapters `1–3` allowlist | Disabled (`noindex`, `Disallow: /`) | Pre-launch approved excerpt release |
| `npm run build:full-local` | `FULL_PUBLICATION` | All `115` chapters | Enabled **only** if `SITE_URL` is set | Local QA or approved final launch |

Always run the publication safety audit after building:
```bash
npm run build:preview
npm run audit:publication
```

`scripts/verify-publication-safety.mjs` verifies:
- Zero `.map` source maps or `.pdf` files in `dist/`
- `dist/robots.txt` contains `Disallow: /` in non-public modes
- `dist/_headers` includes `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` and `Content-Security-Policy`
- `dist/index.html` contains `noindex`
- Zero sentinel prose snippets from Chapters 1, 10, 25, 45, 68, 90, and 115 exist anywhere in `dist/`

---

## 3. Running Tests

```bash
npm run typecheck
npm run lint
npm run test:coverage
npm run test:e2e
```

Playwright serves `dist/` via `npx vite preview --host 127.0.0.1 --port 4173 --strictPort` and writes visual verification screenshots to `test-results/screenshots/`.

---

## 4. Environment Variables

Copy `.env.example` to `.env` for local overrides (`.env` is gitignored):

| Variable | Required? | Purpose |
|---|---|---|
| `PUBLICATION_MODE` | Optional (defaults to `PRIVATE_PREVIEW`) | `PRIVATE_PREVIEW` \| `PUBLIC_EXCERPTS` \| `FULL_PUBLICATION` |
| `SITE_URL` | Empty during preview | Canonical origin without trailing slash (e.g. `https://example.com`). Only enables indexing when `PUBLICATION_MODE=FULL_PUBLICATION`. |
| `VITE_CONTACT_ENDPOINT` | Optional | HTTPS endpoint for Contact & Corrections JSON `POST`. Leave blank for local copyable draft mode. |
| `VITE_NEWSLETTER_ENDPOINT` | Optional | HTTPS endpoint for Newsletter JSON `POST`. Leave blank to disable transmission. |
| `VITE_SUPPORT_PAYMENT_URL` | Optional | Author-verified HTTPS payment link (e.g., approved Indian payment provider). Never place API keys or secrets here. |
| `VITE_SUPPORT_PROVIDER_NAME` | Optional | Display label for the verified provider (e.g., `Razorpay Pages`). |

> **Important CSP Note:** Default `public/_headers` sets `connect-src 'self'`. When enabling an external HTTPS `VITE_CONTACT_ENDPOINT` or `VITE_NEWSLETTER_ENDPOINT`, add that exact origin (e.g. `https://form.example.com`) to `connect-src` inside `scripts/prepare-content.mjs` and rebuild.

> **Never put secrets or API keys in `VITE_*` variables**—Vite embeds them into client JavaScript.

---

## 5. Deploying to Cloudflare (Recommended: Workers Static Assets)

`wrangler.jsonc` is preconfigured for Cloudflare Workers Static Assets with SPA fallback (`not_found_handling: "single-page-application"`).

1. **Create a dedicated private GitHub repository** (do not overwrite unrelated repositories):
   - Confirm `git status` shows **no** `private-manuscript/`, **no** `src/generated/`, **no** `*.pdf`, and **no** `.env`.
   - Push to the private repository.
2. **Authenticate Wrangler** (only when ready to deploy):
   ```bash
   npx wrangler login
   ```
3. **Build in Private Preview mode & audit**:
   ```bash
   npm run build:preview
   npm run audit:publication
   ```
4. **Deploy to a dedicated preview project**:
   ```bash
   npx wrangler deploy
   ```
   (Verify `name` in `wrangler.jsonc` is `human-error-preview` and never collides with existing unrelated projects.)
5. **Protect the preview URL with Cloudflare Access** (Zero Trust → Access → Applications):
   - Add the `*.workers.dev` preview hostname (or staging subdomain).
   - Restrict access with an email allowlist (author & invited reviewers only).
   - This enforces real server-side authentication rather than relying on obscured URLs or client checks.

### Alternative: Cloudflare Pages Fallback
`public/_redirects` (`/* /index.html 200`) and `public/_headers` are both generated automatically by `scripts/prepare-content.mjs`.
- Build command: `npm run build:preview`
- Build output directory: `dist`
- Protect the Pages preview deployment using Cloudflare Access.

---

## 6. Updating Chapters & Metadata

1. Place the updated approved PDFs outside git tracking (or overwrite locally).
2. Re-run the extraction script:
   ```bash
   uv run --with pymupdf --with pillow python scripts/extract-from-pdfs.py
   ```
3. Review diffs in `src/data/catalog.json` (ensure no chapter prose leaked into `catalog.json`).
4. Rebuild and audit:
   ```bash
   npm run build:preview
   npm run audit:publication
   npm run test:coverage
   npm run test:e2e
   ```

---

## 7. Transitioning Publication Mode (Requires Explicit Author Approval)

### Step A — Approved Public Excerpts (`PUBLIC_EXCERPTS`)
1. Confirm the allowlist `APPROVED_EXCERPT_CHAPTERS` in `scripts/prepare-content.mjs` (currently `[1, 2, 3]`).
2. Run `npm run build:excerpts`.
3. Inspect the bundled chapter count logged by `prepare-content`.
4. Note: `verify-publication-safety.mjs` is strict for `PRIVATE_PREVIEW`; confirm Chapters 4–115 are absent from `dist/` before deploying.

### Step B — Full Publication (`FULL_PUBLICATION`)
Only after explicit author approval:
1. Set `PUBLICATION_MODE=FULL_PUBLICATION` and `SITE_URL=https://<confirmed-domain>` in the deployment environment.
2. Update `<meta name="robots">` in `index.html` to `index, follow` (or switch via build template) when ready for search discovery.
3. Run `npm run build` (uses `PUBLICATION_MODE` env var).
4. Verify `dist/robots.txt`, `dist/sitemap.xml` (all 128 URLs), and `dist/_headers` (`X-Robots-Tag: index, follow`).
5. Confirm `dist/` contains zero `.map` files and test reading flow across mobile and desktop.

---

## 8. Connecting a Custom Domain Later

1. In Cloudflare Dashboard → **Workers & Pages** → select `human-error-preview` (or renamed production project) → **Settings → Domains & Routes → Add Custom Domain**.
2. Enter the author-approved domain once purchased and DNS is managed on Cloudflare.
3. Cloudflare automatically provisions TLS certificates.
4. Set `SITE_URL=https://<domain>` and rebuild so canonical metadata, `robots.txt`, and `sitemap.xml` reference the live origin.
