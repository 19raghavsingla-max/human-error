import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

if (!fs.existsSync(distDir)) {
  console.error('dist/ directory does not exist. Run npm run build:preview first.');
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

// 1. No source maps allowed in dist/
for (const file of files) {
  if (file.endsWith('.map')) {
    failures.push(`Source map found in dist/: ${path.relative(rootDir, file)}`);
  }
  if (file.endsWith('.pdf')) {
    failures.push(`PDF asset leaked into dist/: ${path.relative(rootDir, file)}`);
  }
}

// 2. robots.txt must disallow indexing in PRIVATE_PREVIEW
const robotsPath = path.join(distDir, 'robots.txt');
if (!fs.existsSync(robotsPath)) {
  failures.push('dist/robots.txt missing');
} else {
  const robots = fs.readFileSync(robotsPath, 'utf-8');
  if (!robots.includes('Disallow: /')) {
    failures.push('dist/robots.txt does not block crawlers with "Disallow: /"');
  }
}

// 3. _headers must include X-Robots-Tag noindex and CSP
const headersPath = path.join(distDir, '_headers');
if (!fs.existsSync(headersPath)) {
  failures.push('dist/_headers missing');
} else {
  const headers = fs.readFileSync(headersPath, 'utf-8');
  if (!headers.includes('X-Robots-Tag: noindex')) {
    failures.push('dist/_headers missing X-Robots-Tag: noindex');
  }
  if (!headers.includes('Content-Security-Policy:')) {
    failures.push('dist/_headers missing Content-Security-Policy');
  }
}

// 4. Verify unpublished chapter body sentences from private-manuscript DO NOT appear in dist/
const manuscriptPath = path.join(rootDir, 'private-manuscript', 'manuscript.json');
if (fs.existsSync(manuscriptPath)) {
  const manuscript = JSON.parse(fs.readFileSync(manuscriptPath, 'utf-8'));
  // Sample distinctive mid-body sentences across multiple parts (never appear in catalog/UI)
  const sentinels = [1, 10, 25, 45, 68, 90, 115]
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
          `LEAK DETECTED: Chapter ${s.chapter} prose found in ${path.relative(rootDir, file)}`,
        );
      }
    }
  }
  console.log(`Checked ${textFiles.length} built files against ${sentinels.length} unpublished chapter sentinels.`);
} else {
  console.log('Note: private-manuscript/manuscript.json not present; skipped sentinel text scan.');
}

// 5. Verify index.html contains noindex meta tag
const indexPath = path.join(distDir, 'index.html');
if (fs.existsSync(indexPath)) {
  const html = fs.readFileSync(indexPath, 'utf-8');
  if (!/name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) {
    failures.push('dist/index.html missing <meta name="robots" content="noindex, ...">');
  }
}

if (failures.length > 0) {
  console.error('PUBLICATION SAFETY AUDIT FAILED:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log('PUBLICATION SAFETY AUDIT PASSED: 0 leaks, 0 source maps, robots/headers verified.');
