import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const modeIdx = process.argv.indexOf('--mode');
const mode = (modeIdx !== -1 && process.argv[modeIdx + 1]
  ? process.argv[modeIdx + 1]
  : process.env.PUBLICATION_MODE || 'FULL_PUBLICATION'
).toUpperCase();

if (!fs.existsSync(distDir)) {
  console.error('dist/ directory does not exist. Run npm run build first.');
  process.exit(1);
}

const failures = [];

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

const files = walk(distDir);

// 1. No source maps or PDFs allowed in dist/
for (const file of files) {
  if (file.endsWith('.map')) {
    failures.push(`Source map found in dist/: ${path.relative(rootDir, file)}`);
  }
  if (file.endsWith('.pdf')) {
    failures.push(`PDF asset leaked into dist/: ${path.relative(rootDir, file)}`);
  }
}

// 2. robots.txt checks per mode
const robotsPath = path.join(distDir, 'robots.txt');
if (!fs.existsSync(robotsPath)) {
  failures.push('dist/robots.txt missing');
} else {
  const robots = fs.readFileSync(robotsPath, 'utf-8');
  if (mode === 'PRIVATE_PREVIEW' && !robots.includes('Disallow: /')) {
    failures.push('PRIVATE_PREVIEW: dist/robots.txt must contain "Disallow: /"');
  }
  if (mode === 'FULL_PUBLICATION' && !robots.includes('Allow: /')) {
    failures.push('FULL_PUBLICATION: dist/robots.txt must contain "Allow: /"');
  }
}

// 3. _headers checks
const headersPath = path.join(distDir, '_headers');
if (!fs.existsSync(headersPath)) {
  failures.push('dist/_headers missing');
} else {
  const headers = fs.readFileSync(headersPath, 'utf-8');
  if (!headers.includes('Content-Security-Policy:')) {
    failures.push('dist/_headers missing Content-Security-Policy');
  }
  if (mode === 'FULL_PUBLICATION' && !headers.includes('X-Robots-Tag: index, follow')) {
    failures.push('FULL_PUBLICATION: dist/_headers missing X-Robots-Tag: index, follow');
  }
}

// 4. sitemap.xml URL count sanity check when SITE_URL is populated
const sitemapPath = path.join(distDir, 'sitemap.xml');
const siteUrl = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
if (mode === 'FULL_PUBLICATION' && fs.existsSync(sitemapPath) && siteUrl) {
  const xml = fs.readFileSync(sitemapPath, 'utf-8');
  const urlCount = (xml.match(/<loc>/g) || []).length;
  if (urlCount !== 127) {
    failures.push(`FULL_PUBLICATION: expected 127 URLs in dist/sitemap.xml, found ${urlCount}`);
  } else {
    console.log(`[FULL_PUBLICATION] Verified dist/sitemap.xml contains all ${urlCount} public URLs.`);
  }
}

// 5. Verify manuscript completeness in FULL_PUBLICATION (or zero leaks in restricted modes)
const manuscriptPath = path.join(rootDir, 'private-manuscript', 'manuscript.json');
if (fs.existsSync(manuscriptPath)) {
  const manuscript = JSON.parse(fs.readFileSync(manuscriptPath, 'utf-8'));
  const textFiles = files.filter((f) => /\.(js|mjs|css|html|json|txt|xml)$/i.test(f));

  if (mode === 'FULL_PUBLICATION') {
    const ch1 = manuscript.chapters.find((c) => c.number === 1);
    const ch58 = manuscript.chapters.find((c) => c.number === 58);
    const ch115 = manuscript.chapters.find((c) => c.number === 115);
    for (const ch of [ch1, ch58, ch115]) {
      const snippet = (ch?.paragraphs[0] || '').replace(/\[\^\d+\]|\*/g, '').slice(0, 40);
      const found = textFiles.some((f) => fs.readFileSync(f, 'utf-8').includes(snippet));
      if (!found) {
        failures.push(`FULL_PUBLICATION: expected Chapter ${ch?.number} prose missing from dist/`);
      }
    }
    console.log(`[FULL_PUBLICATION] Verified Ch. 1, 58, 115 prose present in dist/ (${manuscript.chapters.length} total chapters).`);
  } else {
    const sentinelChapters =
      mode === 'PUBLIC_EXCERPTS' ? [4, 10, 25, 45, 68, 90, 115] : [1, 10, 25, 45, 68, 90, 115];
    const sentinels = sentinelChapters
      .map((num) => manuscript.chapters.find((c) => c.number === num))
      .filter(Boolean)
      .map((ch) => ({
        chapter: ch.number,
        snippet: (ch.paragraphs[2] || ch.paragraphs[1] || '').replace(/\[\^\d+\]|\*/g, '').slice(0, 60),
      }))
      .filter((s) => s.snippet.length >= 25);

    for (const file of textFiles) {
      const content = fs.readFileSync(file, 'utf-8');
      for (const s of sentinels) {
        if (content.includes(s.snippet)) {
          failures.push(`LEAK DETECTED (${mode}): Chapter ${s.chapter} prose found in ${path.relative(rootDir, file)}`);
        }
      }
    }
  }
}

// 6. Verify index.html robots meta, absolute og:image, and valid JSON-LD when SITE_URL is set
const indexPath = path.join(distDir, 'index.html');
if (fs.existsSync(indexPath)) {
  const html = fs.readFileSync(indexPath, 'utf-8');
  if (mode === 'FULL_PUBLICATION' && !/name=["']robots["'][^>]*content=["']index,\s*follow/i.test(html)) {
    failures.push('FULL_PUBLICATION: dist/index.html missing index, follow meta tag');
  }
  if (mode === 'FULL_PUBLICATION' && siteUrl) {
    if (!html.includes(`property="og:image" content="${siteUrl}/og-cover.jpg"`)) {
      failures.push('FULL_PUBLICATION: dist/index.html og:image must be an absolute HTTPS URL');
    }
    const ldMatch = html.match(/<script id="human-error-ldjson" type="application\/ld\+json">([\s\S]*?)<\/script>/);
    if (!ldMatch) {
      failures.push('FULL_PUBLICATION: dist/index.html missing static JSON-LD script');
    } else {
      try {
        const parsed = JSON.parse(ldMatch[1]);
        const types = new Set((parsed['@graph'] || []).map((n) => n['@type']));
        for (const required of ['WebSite', 'Person', 'Book', 'WebPage']) {
          if (!types.has(required)) {
            failures.push(`FULL_PUBLICATION: static JSON-LD missing @type ${required}`);
          }
        }
        console.log(`[FULL_PUBLICATION] Verified static JSON-LD @graph (${[...types].join(', ')}).`);
      } catch (err) {
        failures.push(`FULL_PUBLICATION: static JSON-LD failed to parse (${err.message})`);
      }
    }
  }
}

if (failures.length > 0) {
  console.error('PUBLICATION AUDIT FAILED:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(`PUBLICATION AUDIT PASSED (${mode}): 0 source maps, 0 PDFs, robots/headers/SEO verified.`);
