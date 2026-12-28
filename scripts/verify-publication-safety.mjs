import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const modeIdx = process.argv.indexOf('--mode');
const mode = (modeIdx !== -1 && process.argv[modeIdx + 1]
  ? process.argv[modeIdx + 1]
  : process.env.PUBLICATION_MODE || 'PRIVATE_PREVIEW'
).toUpperCase();

if (!fs.existsSync(distDir)) {
  console.error('dist/ directory does not exist. Run a build script first.');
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
  if (mode === 'PUBLIC_EXCERPTS' && !robots.includes('Allow: /')) {
    failures.push('PUBLIC_EXCERPTS: dist/robots.txt must contain "Allow: /"');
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
  if (mode === 'PRIVATE_PREVIEW' && !headers.includes('X-Robots-Tag: noindex')) {
    failures.push('PRIVATE_PREVIEW: dist/_headers missing X-Robots-Tag: noindex');
  }
  if (mode === 'PUBLIC_EXCERPTS' && !headers.includes('X-Robots-Tag: index, follow')) {
    failures.push('PUBLIC_EXCERPTS: dist/_headers missing X-Robots-Tag: index, follow');
  }
}

// 4. Verify unpublished chapter prose sentinels DO NOT appear in dist/
const manuscriptPath = path.join(rootDir, 'private-manuscript', 'manuscript.json');
if (fs.existsSync(manuscriptPath) && mode !== 'FULL_PUBLICATION') {
  const manuscript = JSON.parse(fs.readFileSync(manuscriptPath, 'utf-8'));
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

  const textFiles = files.filter((f) => /\.(js|mjs|css|html|json|txt|xml)$/i.test(f));
  for (const file of textFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    for (const s of sentinels) {
      if (content.includes(s.snippet)) {
        failures.push(
          `LEAK DETECTED (${mode}): Chapter ${s.chapter} prose found in ${path.relative(rootDir, file)}`,
        );
      }
    }
  }
  console.log(
    `[${mode}] Checked ${textFiles.length} built files against ${sentinels.length} unpublished chapter sentinels.`,
  );
} else if (mode === 'FULL_PUBLICATION') {
  console.log('[FULL_PUBLICATION] Sentinel exclusion skipped (all 115 chapters intentionally bundled).');
} else {
  console.log('Note: private-manuscript/manuscript.json not present; skipped sentinel text scan.');
}

// 5. Verify sitemap never exposes unpublished chapters in PUBLIC_EXCERPTS
if (mode === 'PUBLIC_EXCERPTS') {
  const sitemapPath = path.join(distDir, 'sitemap.xml');
  if (fs.existsSync(sitemapPath)) {
    const sitemap = fs.readFileSync(sitemapPath, 'utf-8');
    if (/\/read\/([4-9]|[1-9]\d|1\d\d)</.test(sitemap)) {
      failures.push('PUBLIC_EXCERPTS: dist/sitemap.xml contains unpublished chapter URL (>=4)');
    }
  }
}

// 6. Verify index.html robots meta matches mode
const indexPath = path.join(distDir, 'index.html');
if (fs.existsSync(indexPath)) {
  const html = fs.readFileSync(indexPath, 'utf-8');
  if (mode === 'PRIVATE_PREVIEW' && !/name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) {
    failures.push('PRIVATE_PREVIEW: dist/index.html missing noindex meta tag');
  }
  if (mode === 'PUBLIC_EXCERPTS' && !/name=["']robots["'][^>]*content=["']index,\s*follow/i.test(html)) {
    failures.push('PUBLIC_EXCERPTS: dist/index.html missing index, follow meta tag');
  }
}

if (failures.length > 0) {
  console.error('PUBLICATION SAFETY AUDIT FAILED:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(`PUBLICATION SAFETY AUDIT PASSED (${mode}): 0 leaks, 0 source maps, robots/headers verified.`);
