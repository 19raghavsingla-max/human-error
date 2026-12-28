# HUMAN ERROR — Public Deployment, Email Notifications & Google Search Console Guide

The website defaults to **`FULL_PUBLICATION`** mode: all **6 parts and 115 chapters (79,085 words)** are freely readable, indexable, and permanently accessible with no login, paywall, or registration.

---

## 1. Local Commands

```bash
npm install
npm run dev              # Local dev server (FULL_PUBLICATION, all 115 chapters)
npm run build            # Generates all 115 chapters + SEO files + builds dist/
npm run audit:publication # Verifies Ch. 1, 58, 115 present, 0 .map, 0 .pdf, headers/robots
npm run typecheck
npm run lint
npx vitest run           # 11 test files, 33 tests (including Worker review API)
npm run test:e2e         # Verifies ALL 115 chapters, 6 parts, vertical 3D hero, redirects, mobile
```

---

## 2. Environment Variables & Secrets

Copy `.env.example` to `.env` for local overrides (never commit `.env`):

### Build-Time Public Variables
| Variable | Default | Purpose |
|---|---|---|
| `PUBLICATION_MODE` | `FULL_PUBLICATION` | All 115 chapters public & indexable |
| `SITE_URL` | *(empty locally)* | **Set to your production origin** (e.g. `https://humanerrorbook.com`, no trailing slash) before building so `sitemap.xml` emits all **129 public URLs**, `robots.txt` includes `Sitemap:`, canonical URLs activate, and `Book` + `WebSite` JSON-LD are injected. |
| `VITE_NEWSLETTER_ENDPOINT` | *(empty)* | Optional HTTPS endpoint for edition update notices (add origin to `connect-src` in `scripts/prepare-content.mjs` if enabled). |

### Server-Side Secrets (Cloudflare Worker Secrets ONLY — NEVER prefix with `VITE_`)
| Secret | Required for Email? | Purpose |
|---|---|---|
| `REVIEW_NOTIFICATION_EMAIL` | **Yes** | Your inbox email address where Reader Reviews are sent (never hardcoded, never exposed publicly). |
| `RESEND_API_KEY` | **Yes** | Free-tier API key from [Resend](https://resend.com) (free tier: 3,000 emails/month, 100/day). |
| `REVIEW_FROM_EMAIL` | Optional | Verified sender address in Resend (e.g. `HUMAN ERROR Reviews <reviews@yourdomain.com>`). Defaults to `HUMAN ERROR Reviews <onboarding@resend.dev>` for initial sandbox testing. |
| `ALLOWED_ORIGINS` | Optional | Comma-separated extra CORS origins if needed (defaults to same-origin only). |

---

## 3. Setting Up Email Notifications for Reader Reviews (Resend Free Tier)

1. Create a free account at **https://resend.com**.
2. Go to **API Keys → Create API Key** (permission: *Sending access*). Copy the key (`re_...`).
3. *(Recommended for production)* Under **Domains → Add Domain**, verify your custom domain DNS records so notifications come from `reviews@yourdomain.com` instead of the sandbox sender.
4. Once authenticated with Wrangler (`npx wrangler login`), store your secrets securely on Cloudflare:
   ```bash
   npx wrangler secret put REVIEW_NOTIFICATION_EMAIL
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put REVIEW_FROM_EMAIL   # optional if using verified domain
   ```
5. Deploy (`npm run build && npx wrangler deploy`), open `/reviews`, submit a test review, and verify it arrives in your inbox.

### Approving a Reader Review for Public Display
Submissions are **never** published automatically. To publish an approved review:
1. Add an entry (WITHOUT the reader's private email address!) to `src/data/approved-reviews.json`:
   ```json
   {
     "id": "rev-001",
     "readerName": "Reader Name",
     "title": "Optional Headline",
     "rating": 5,
     "category": "General Review",
     "chapter": 14,
     "message": "Approved review text.",
     "approvedAt": "2026-12-28"
   }
   ```
2. Rebuild and redeploy.

---

## 4. Cloudflare Deployment (Workers + Static Assets)

`wrangler.jsonc` runs `worker/index.ts` first for `/api/*` (`POST /api/reviews`) and serves the built SPA from `./dist` via the `ASSETS` binding with `single-page-application` fallback.

```bash
# 1. Authenticate (one-time)
npx wrangler login

# 2. Build with your confirmed production domain
$env:SITE_URL = "https://<your-domain>"
npm run build
npm run audit:publication

# 3. Verify secrets are configured (Section 3 above), then deploy
npx wrangler deploy
```

> **Note on Rate Limiting:** `worker/index.ts` includes isolate-local per-IP rate limiting (5 submissions / 10 min) and duplicate submission deduplication, plus honeypot trap and elapsed-time validation. For strict globally shared rate limiting across all Cloudflare edge POPs, add a Cloudflare Rate Limiting binding or WAF rule on `/api/reviews`.

---

## 5. Google Search Console Setup

1. **Production website URL**: `https://<your-domain>` (replace after deploying with `SITE_URL` set).
2. **Sitemap URL**: `https://<your-domain>/sitemap.xml` (contains **129 URLs**: `/`, `/about`, `/read`, `/author`, `/references`, `/reviews`, `/part/1`–`/part/6`, `/read/1`–`/read/115`).
3. **Verify ownership**:
   - Open [Google Search Console](https://search.google.com/search-console).
   - Add a **Domain property** (recommended for Cloudflare DNS).
   - Copy the provided DNS `TXT` record into Cloudflare **DNS → Records** (`@`, TXT value from Google) and click **Verify**.
4. **Submit sitemap**:
   - In Search Console → **Sitemaps**, enter `sitemap.xml` and click **Submit**.
5. **Request homepage indexing**:
   - Use **URL Inspection** → paste `https://<your-domain>/` → **Test Live URL** → **Request Indexing**.
6. **Request key page indexing**:
   - Repeat URL Inspection / Request Indexing for `/about`, `/read`, `/part/1` through `/part/6`, `/read/1`, `/author`, and `/reviews`. Google discovers the remaining 114 chapters through the sitemap and internal links.

> Google indexing requires the site to be publicly deployed without authentication walls and with `SITE_URL` configured at build time.
