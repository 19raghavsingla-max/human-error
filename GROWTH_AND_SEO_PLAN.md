# HUMAN ERROR — Post-Launch Growth, SEO & Global Discovery Playbook

> **Official Site:** https://human-error.19raghavsingla.workers.dev
> **Author:** Raghav Singla
> **Edition:** Final Proof Edition · v5.0 (6 parts · 115 chapters · 330 print pages · 79,085 words)
> **Genre:** Philosophical Nonfiction
> **Rule:** Never invent ISBNs, publishers, publication dates, sales figures, awards, fake reviews, or unverified profiles.

---

## 1. International Search Query Map (No Keyword Stuffing)

### Primary Brand & Author Queries
- `Human Error by Raghav Singla`
- `Raghav Singla author`
- `Human Error book`
- `Human Error philosophical book`
- `HUMAN ERROR Raghav Singla read online`

### Thematic & Long-Tail Queries (grounded in actual manuscript topics)
- `books about reality and perception`
- `philosophical books about human psychology`
- `why two people remember the same event differently` (maps to Ch. 1)
- `when an explanation becomes a belief` (maps to Ch. 2)
- `when belief becomes identity` (maps to Ch. 3)
- `philosophical nonfiction on self-deception and memory` (Part I)
- `philosophy of ambition desire and comparison` (Part II)
- `how power and institutions shape belief` (Part III & Part V)
- `books on responsibility intimacy and moral cost` (Part IV)
- `philosophy of time mortality and meaning` (Part VI)

**Language & URL Strategy:** All 127 public URLs carry `lang="en"`, `og:locale="en_US"`, clean self-referencing `<link rel="canonical">`, and `hreflang="en"` + `hreflang="x-default"`. Do not spin up translated URLs until a real human-reviewed translation exists.

---

## 2. Analytics Dashboard Plan (Free, Privacy-First)

### Recommended Setup: Cloudflare Web Analytics (Default Free Option)
Zero cookies, no consent banner required, no personal data collected, native to your existing Cloudflare Workers host.

1. Open **Cloudflare Dashboard → Web Analytics → Add a site**.
2. Enter hostname `human-error.19raghavsingla.workers.dev`.
3. Copy the beacon token (hex string) into `VITE_CF_WEB_ANALYTICS_TOKEN` at build time — the build script automatically permits `static.cloudflareinsights.com` and `cloudflareinsights.com` in CSP only when set.

### Optional Setup: Google Analytics 4 (Consent-Gated)
Set `VITE_GA4_MEASUREMENT_ID=G-XXXXXXXXXX` only if you add an explicit consent prompt storing `localStorage['human-error:analytics-consent'] = 'granted'`. `src/lib/analytics.ts` already enforces `anonymize_ip: true`, disables Google Signals & ad personalization, and respects Do-Not-Track (`DNT`) and Global Privacy Control (`GPC`).

### Pre-Wired Non-PII Events (`src/lib/analytics.ts`)
| Event Name | Trigger | Non-PII Properties |
|---|---|---|
| `page_view` | Route navigation | `page_path`, `page_title` |
| `book_info_view` | Hero `Explore the Ideas` & `/about` mount | `location` |
| `book_preview_click` | Hero `Read the Book`, excerpt `Continue Chapter N`, footer `Begin Chapter 1` | `location`, `chapter` |
| `chapter_read_start` | Opening any of the 115 chapters | `chapter`, `part` |
| `testimonials_view` | `WHAT REMAINS WITH THE READER` enters viewport (once) | `section` |
| `review_submitted` | Successful `200` from `POST /api/reviews` | `category`, `hasRating` (no name/email/text!) |
| `chapter_share` | Reader clicks chapter Share button | `chapter`, `method` |
| `external_link_click` | DOI references or configured external profile/listing links | `label`, optional `ref` |

### Weekly Dashboard Metrics to Watch
1. **Top Landing Pages** (`/`, `/about`, `/read/1`, thematic chapters).
2. **Reader Entry Funnel:** Homepage → `book_preview_click` → `chapter_read_start` → Ch. 2+ depth.
3. **Scroll Credibility:** `testimonials_view` ratio vs homepage visits.
4. **Word-of-Mouth Signal:** `chapter_share` + `review_submitted` rate.
5. **Country / Region & Device Split:** Desktop vs Mobile reading share across India, US, UK, Canada, Australia, EU.

---

## 3. Google Search Console Monitoring Checklist (Manual Access)

Search Console API credentials are not connected in this environment, so no live impressions/clicks/position numbers are reported here. Run this weekly check directly in [Google Search Console](https://search.google.com/search-console):

1. **Performance → Search Results (Last 28 days):** Export Queries + Pages CSV; track:
   - Total Impressions & Clicks
   - Average CTR (target > 3% on branded queries, rewrite weak meta descriptions if high impressions + < 1% CTR)
   - Average Position for `human error raghav singla` and thematic queries
2. **Indexing → Pages:** Confirm indexed count trends toward **127 public URLs**; inspect any *"Crawled – currently not indexed"* chapters for title/lead clarity.
3. **Sitemaps:** Confirm `https://human-error.19raghavsingla.workers.dev/sitemap.xml` shows *Success* with 127 discovered URLs.
4. **Core Web Vitals (Mobile & Desktop):** Watch LCP (< 2.5s), INP (< 200ms), CLS (< 0.1).
5. **Enhancements → Breadcrumbs:** Validate zero structured-data errors after deployment.

---

## 4. Author Digital Identity Kit — Raghav Singla

**Consistent Name:** `Raghav Singla`
**Official Site:** `https://human-error.19raghavsingla.workers.dev`
**Author Page:** `https://human-error.19raghavsingla.workers.dev/author`
**Core Book Line:** *HUMAN ERROR* — A philosophical exploration of the realities we construct and the truths we avoid. Six parts, 115 chapters, freely readable online.

> Use your verbatim bio from page 330 of the v5.0 manuscript everywhere so Google's entity graph connects your author page, profiles, and book cleanly. Do not add invented degrees, awards, or credentials.

### Platform-Specific Recommendations (Create Only With Your Own Authorization)
1. **Goodreads** (Free): Wait until an ISBN or retail edition (e.g., Kindle/print) is live, claim via *"Is this you? Let us know!"*, link `https://human-error.19raghavsingla.workers.dev`, then pass `VITE_GOODREADS_URL` into the build so `Person.sameAs` & `Book.sameAs` update automatically.
2. **LinkedIn** (Free): Add *Author — HUMAN ERROR (Philosophical Nonfiction)* in Headline/Featured linking to `/read/1` and `/about`. Share weekly essays tied to perception, judgement, ambition, and institutions.
3. **Instagram** (Free): Bio linking to official site; visual grid matching obsidian / warm ivory / muted crimson / deep teal typography — carousel reflections and voiceover reels.
4. **Google Author Discovery** (Free): Keep `Person` JSON-LD (`@id: .../author#author`) synced with real `sameAs` links; once a book listing is live on Google Books/Amazon/Goodreads, Google begins linking your entity naturally over time.
5. **Open Library / The StoryGraph / LibraryThing** (All Free): List *HUMAN ERROR* manually with accurate metadata so international readers can shelve, tag, and review it independent of Amazon.

---

## 5. Book Discovery & Distribution Matrix (Verified Free vs Tradeoffs)

| Platform | Cost | ISBN Needed? | Important Tradeoff / Note |
|---|---|---|---|
| **Official Website (Live)** | Free (Cloudflare Workers free tier) | No | All 115 chapters freely accessible and indexable now. |
| **Google Play Books Partner Center** | Free (70% royalty on paid sales; can set free or preview) | Optional (Google assigns free `GGKEY` if unset) | Accepts EPUB (preferred) and/or searchable PDF with cover JPG/PNG. Great for Google Books discovery. |
| **Open Library** (Internet Archive) | Free | Optional | Manual work entry with title, author, pages (330), cover, official website URL. |
| **The StoryGraph** | Free | Optional | Add manually via `app.thestorygraph.com/books/new`; strong nonfiction/mood-tagged reader base. |
| **LibraryThing** | Free | Optional | Add manually under *Add Books → Add Manually*; request *LibraryThing Author* status. |
| **Amazon KDP (eBook & Paperback)** | Free to publish | eBook: No (ASIN assigned). Paperback: Mandatory (free KDP ISBN locks imprint to Amazon; **India:** Raja Rammohun Roy National Agency issues free/nominal independent ISBNs). | **Critical Warning:** Do **NOT** enroll in *KDP Select* (70% India tier exclusivity) while keeping all 115 chapters free online — KDP Select requires Amazon digital exclusivity for 90 days. Use the **35% non-exclusive** option if publishing an eBook alongside the free website. Also note KDP POD does not distribute paperbacks natively on Amazon.in. |
| **Goodreads Author Program** | Free | Yes — requires book listed on a major retailer first with ISBN/ASIN | Once listed on Amazon/Google Play Books, claim your Author Dashboard and add your official site link. |

### Ready-to-Use Metadata Submission Sheet
- **Title:** `HUMAN ERROR`
- **Genre:** `Philosophical Nonfiction` (`BISAC: PHI000000` / `PSY000000`)
- **Author:** `Raghav Singla`
- **Language:** `English`
- **Print Spec (if print edition):** `330 pages · 6 × 9 in (152.4 × 228.6 mm)`
- **Official Website:** `https://human-error.19raghavsingla.workers.dev`
- **Cover Asset:** `public/og-cover.jpg` (1200×630 social) / full-res front cover in `src/assets/cover-front.webp` (export JPG/PNG ≥ 1600px tall for Google/Amazon)
- **Short Description:** *Across six parts and one hundred fifteen chapters, HUMAN ERROR examines the quiet fractures between what happens, what we remember, and what we come to believe.*
- **Extended Description:** Use both verbatim paragraphs of `backCoverDescription` in `src/data/catalog.json`.
- **Missing Metadata (Do NOT Invent):** ISBN-13, formal publication date, publisher imprint (confirm before submitting to ISBN-requiring retailers).

---

## 6. 30-Day Organic Content Strategy

**Tone:** Quietly unsettling, intellectually honest, dark-editorial, never preachy or motivational. Every post points gently to a real chapter URL.

### Week 1 — Reality & Perception (Part I: Ch. 1–6)
- **Day 1 (LinkedIn — Book Intro):** *"Two people can sit through the same room, the same conversation, the same silence—and walk out remembering two incompatible worlds."* Link `/read/1`.
- **Day 2 (Instagram Carousel — 5 slides):** *"When an Explanation Becomes a Belief"* (obsidian background, ivory serif lines from Ch. 2 theme, final slide: free online link).
- **Day 3 (Short-Form Video Script, 40s):** Voiceover over dark slow-moving texture: *"The mind is the instrument through which reality is understood—and sometimes one of the obstacles to understanding it."* Ask: *What belief did you inherit before you tested it?*
- **Day 4 (Author Intro Post — LinkedIn):** Why you chose to make all 115 chapters free online without paywalls or noise. Link `/author`.
- **Day 5 (Community Discussion — Reddit/r/philosophybooks, StoryGraph, Discord):** Genuine open question (no spam drop): *Do you think memory preserves events, or edits them to protect our self-image?*
- **Day 6 (Website Reading Highlight / Share):** Post quote graphic featuring **SHURJAL PANAT** verbatim testimonial + link `/reviews`.
- **Day 7 (Rest / Reply):** Reply thoughtfully to every single comment; ask what chapter made them pause.

### Week 2 — Ambition, Comparison & Constructed Lives (Part II: Ch. 21–44)
- **Day 8 (LinkedIn):** How comparison disguises itself as ambition — point to `/part/2`.
- **Day 9 (IG Carousel):** *"The difference between wanting something and wanting to be seen having it."*
- **Day 10 (Short-Form Video Script, 35s):** *"Ask yourself: if nobody watched you succeed, would the life you are building still feel like yours?"*
- **Day 11 (Search-Friendly Essay Idea):** Publish/pitch short piece: *Why We Defend Stories That No Longer Fit Who We Are* linking naturally to Ch. 3 & Ch. 4.
- **Day 12 (Community Prompt):** *"What was a goal you chased only because everyone around you admired it?"*
- **Day 13 (Reader Credibility Post):** Share **PRIYANSHU** verbatim testimonial (*"NICE IDEOLOGY"*) with dark gold-star visual.
- **Day 14 (LinkedIn):** Reflections on freedom vs fear of loss. Link `/part/2`.

### Week 3 — Power, Institutions & Shared World (Part III & V)
- **Day 15 (LinkedIn):** Why institutions reward certainty over curiosity — link `/part/3`.
- **Day 16 (IG Carousel):** *"No observer sees everything."* 4 slides mapping how judgement narrows perception.
- **Day 17 (Short-Form Video Script, 45s):** Contrast between information and interpretation; close on *"Read Part III free online."*
- **Day 18 (Scholarly Transparency Post):** Highlight the 7 verified DOI citations on `/references` — signals intellectual rigor.
- **Day 19 (Community Discussion):** *"When does collective belief stop helping a society coordinate and start blinding it?"*
- **Day 20 (Reader Credibility Post):** Share **ARNAV ARORA** verbatim testimonial (*"CONGRATS!! AMAZING BOOK"*) cleanly.
- **Day 21 (LinkedIn):** *What Remains* teaser — setting up the final week on mortality & meaning (`/part/6`).

### Week 4 — Responsibility, Time & What Remains (Part IV & VI)
- **Day 22 (IG Carousel):** *"A life is formed by what you repeatedly choose, not what you claim to value."*
- **Day 23 (LinkedIn):** Short reflection on *The Cost of Becoming* (`/part/4`).
- **Day 24 (Short-Form Video Script, 50s):** Quiet reading of the opening lines of Chapter 1 (`The Same Event, Two Different Worlds`) directly from the manuscript.
- **Day 25 (Search-Friendly Essay Idea):** *How Philosophical Nonfiction Can Be Read as Questions Instead of Answers* (drawing on `A Note Before Reading` on `/about`).
- **Day 26 (Community Prompt):** *"What's a nonfiction book that changed the questions you ask, rather than giving you answers?"*
- **Day 27 (Direct Outreach):** Send 5 tailored pitches using Section 7 drafts below.
- **Day 28 (LinkedIn):** Behind-the-scenes on structuring 330 pages across 6 parts and 115 chapters.
- **Day 29 (Reader Dialogue Call):** Invite readers to submit honest criticism or favourite chapters on `/reviews`.
- **Day 30 (Monthly Review):** Check Search Console queries + Cloudflare Web Analytics top chapters; double down on the 2 chapters earning the most engagement.

---

## 7. Ethical Backlink Strategy & Outreach Drafts

Focus strictly on genuine literary blogs, philosophy newsletters, indie book reviewers, student philosophy societies, and reading podcasts. **Never** buy backlinks, mass-submit, or trade fake reviews.

### Draft A — Literary / Philosophy Blog or Newsletter
> **Subject:** Free 115-chapter philosophical nonfiction book for review — *HUMAN ERROR*
>
> Hi [Name],
>
> I read your piece on [specific article/book they reviewed] and appreciated how closely you engaged with [specific idea].
>
> I recently released *HUMAN ERROR*, a philosophical nonfiction book across six parts and 115 chapters examining perception, memory, identity, ambition, power, and meaning. Rather than putting it behind a paywall, the complete edition is freely readable online (no sign-up):
> https://human-error.19raghavsingla.workers.dev
>
> If it aligns with what your readers enjoy, I'd be glad to hear your honest thoughts—criticism included. No obligation to cover it.
>
> Warmly,
> Raghav Singla

### Draft B — Podcast / Interview Pitch
> **Subject:** Guest idea: why the observer mistakes interpretation for reality (*HUMAN ERROR*)
>
> Hi [Host Name],
>
> Your conversation with [recent guest] on [topic] stood out to me—especially the tension between [specific detail].
>
> I'm Raghav Singla, author of *HUMAN ERROR* (6 parts, 115 chapters, freely readable at https://human-error.19raghavsingla.workers.dev). The book asks how quickly our interpretations harden into certainties—across memory, relationships, ambition, and collective belief.
>
> I'd love to explore a conversation around [2 crisp questions tailored to their show] if that fits an upcoming episode.
>
> Best,
> Raghav Singla

### Draft C — Honest Reader / Book Reviewer Invite
> **Subject:** Would love your honest take on *HUMAN ERROR*
>
> Hi [Name],
>
> I've followed your nonfiction reviews on [platform]. I recently published *HUMAN ERROR* online in full—free, zero ads, no registration—at https://human-error.19raghavsingla.workers.dev.
>
> Even reading just Chapters 1–3 (*The Stories We Live Inside*) gives a clear sense of the voice. If it resonates—or if you think something falls short—I welcome honest feedback anytime at https://human-error.19raghavsingla.workers.dev/reviews.
>
> Thank you for your time,
> Raghav Singla
