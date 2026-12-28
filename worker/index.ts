export interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
  REVIEW_NOTIFICATION_EMAIL?: string;
  RESEND_API_KEY?: string;
  REVIEW_FROM_EMAIL?: string;
  ALLOWED_ORIGINS?: string;
}

interface ReviewPayload {
  readerName?: unknown;
  email?: unknown;
  title?: unknown;
  rating?: unknown;
  category?: unknown;
  chapter?: unknown;
  message?: unknown;
  website?: unknown;
  elapsedMs?: unknown;
  submissionId?: unknown;
}

const VALID_CATEGORIES = new Set([
  'General Review',
  'Thoughtful Criticism',
  'Favourite Chapter',
  'Correction / Typographical Error',
  'Other',
]);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BODY_BYTES = 16_384;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_PER_IP = 5;
const MIN_ELAPSED_MS = 1500;
const DEDUP_WINDOW_MS = 15 * 60 * 1000;

// Best-effort isolate-local rate-limit and dedup maps.
// For strict global limits across all edge POPs, bind Cloudflare Rate Limiting in wrangler.jsonc.
const ipHits = new Map<string, number[]>();
const seenSubmissions = new Map<string, number>();

function jsonResponse(data: Record<string, unknown>, status: number, extraHeaders?: HeadersInit) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function checkRateLimit(ip: string, now: number): boolean {
  const recent = (ipHits.get(ip) ?? []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_PER_IP) {
    ipHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return true;
}

function pruneDedup(now: number): void {
  if (seenSubmissions.size > 500) {
    for (const [key, ts] of seenSubmissions.entries()) {
      if (now - ts > DEDUP_WINDOW_MS) {
        seenSubmissions.delete(key);
      }
    }
  }
}

function isOriginAllowed(request: Request, env: Env): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const reqOrigin = new URL(request.url).origin;
  if (origin === reqOrigin) return true;
  if (!env.ALLOWED_ORIGINS) return false;
  const allowlist = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean);
  return allowlist.includes(origin);
}

export async function handleReviewSubmission(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'POST' });
  }

  if (!isOriginAllowed(request, env)) {
    return jsonResponse({ ok: false, error: 'Origin not permitted.' }, 403);
  }

  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    return jsonResponse({ ok: false, error: 'Expected application/json payload.' }, 415);
  }

  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader && Number(contentLengthHeader) > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'Submission payload is too large.' }, 413);
  }

  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return jsonResponse({ ok: false, error: 'Could not read request body.' }, 400);
  }
  if (rawText.length > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'Submission payload is too large.' }, 413);
  }

  let payload: ReviewPayload;
  try {
    payload = JSON.parse(rawText) as ReviewPayload;
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON syntax.' }, 400);
  }

  if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
    return jsonResponse({ ok: true, message: 'Thank you. Your submission has been received.' }, 200);
  }

  if (typeof payload.elapsedMs === 'number' && payload.elapsedMs < MIN_ELAPSED_MS) {
    return jsonResponse(
      { ok: false, error: 'Please take a moment to review your message before submitting.' },
      400,
    );
  }

  const now = Date.now();
  const clientIp = request.headers.get('cf-connecting-ip') ?? 'unknown';
  if (!checkRateLimit(clientIp, now)) {
    return jsonResponse(
      { ok: false, error: 'Too many submissions from this connection. Please wait a few minutes.' },
      429,
    );
  }

  const readerName = typeof payload.readerName === 'string' ? payload.readerName.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const title = typeof payload.title === 'string' ? payload.title.trim() : '';
  const category = typeof payload.category === 'string' ? payload.category.trim() : 'General Review';
  const message = typeof payload.message === 'string' ? payload.message.trim() : '';
  const rating =
    typeof payload.rating === 'number' && Number.isInteger(payload.rating)
      ? payload.rating
      : null;
  const chapter =
    typeof payload.chapter === 'number' && Number.isInteger(payload.chapter)
      ? payload.chapter
      : null;
  const submissionId = typeof payload.submissionId === 'string' ? payload.submissionId.trim() : '';

  if (readerName.length < 2 || readerName.length > 100) {
    return jsonResponse({ ok: false, error: 'Reader name must be 2–100 characters.' }, 422);
  }
  if (email && (email.length > 160 || !EMAIL_PATTERN.test(email))) {
    return jsonResponse({ ok: false, error: 'Provided email address is invalid.' }, 422);
  }
  if (title.length > 140) {
    return jsonResponse({ ok: false, error: 'Review title must be 140 characters or fewer.' }, 422);
  }
  if (!VALID_CATEGORIES.has(category)) {
    return jsonResponse({ ok: false, error: 'Invalid review category.' }, 422);
  }
  if (rating !== null && (rating < 1 || rating > 5)) {
    return jsonResponse({ ok: false, error: 'Rating must be between 1 and 5.' }, 422);
  }
  if (chapter !== null && (chapter < 1 || chapter > 115)) {
    return jsonResponse({ ok: false, error: 'Chapter reference must be between 1 and 115.' }, 422);
  }
  if (message.length < 15 || message.length > 4000) {
    return jsonResponse({ ok: false, error: 'Review message must be 15–4,000 characters.' }, 422);
  }

  pruneDedup(now);
  const fingerprint = submissionId || `${readerName.toLowerCase()}::${message.slice(0, 80).toLowerCase()}`;
  const prevTs = seenSubmissions.get(fingerprint);
  if (prevTs && now - prevTs < DEDUP_WINDOW_MS) {
    return jsonResponse(
      { ok: false, error: 'This review appears to have already been submitted.' },
      409,
    );
  }

  const recipient = env.REVIEW_NOTIFICATION_EMAIL?.trim();
  const apiKey = env.RESEND_API_KEY?.trim();
  const fromAddress = env.REVIEW_FROM_EMAIL?.trim() || 'HUMAN ERROR Reviews <onboarding@resend.dev>';

  if (!recipient || !apiKey) {
    console.warn(
      JSON.stringify({
        event: 'review_email_unconfigured',
        hasRecipient: Boolean(recipient),
        hasApiKey: Boolean(apiKey),
      }),
    );
    return jsonResponse(
      {
        ok: false,
        error:
          'Email notifications are not yet configured on this deployment. Set REVIEW_NOTIFICATION_EMAIL and RESEND_API_KEY in Cloudflare Workers Secrets.',
      },
      503,
    );
  }

  const timestampIso = new Date(now).toISOString();
  const subject = `[HUMAN ERROR] ${category}${chapter ? ` — Ch. ${chapter}` : ''}: ${title || readerName}`;

  const textBody = [
    'New Reader Review Submission — HUMAN ERROR',
    '==========================================',
    `Reader Name: ${readerName}`,
    `Reader Email: ${email || '(not supplied)'}`,
    `Review Title: ${title || '(none)'}`,
    `Rating: ${rating ? `${rating} / 5` : '(not rated)'}`,
    `Category: ${category}`,
    `Chapter Reference: ${chapter ? `Chapter ${chapter}` : '(none)'}`,
    `Submitted At (UTC): ${timestampIso}`,
    '',
    'Review Message:',
    message,
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Georgia, serif; color: #181715; max-width: 640px; line-height: 1.6;">
      <h2 style="margin-bottom: 12px;">New Reader Review — <em>HUMAN ERROR</em></h2>
      <table style="border-collapse: collapse; width: 100%; font-family: system-ui, sans-serif; font-size: 13px; margin-bottom: 18px;">
        <tr><td style="padding: 4px 12px 4px 0; color: #5c564d;">Reader Name</td><td>${escapeHtml(readerName)}</td></tr>
        <tr><td style="padding: 4px 12px 4px 0; color: #5c564d;">Reader Email</td><td>${escapeHtml(email || '(not supplied)')}</td></tr>
        <tr><td style="padding: 4px 12px 4px 0; color: #5c564d;">Review Title</td><td>${escapeHtml(title || '(none)')}</td></tr>
        <tr><td style="padding: 4px 12px 4px 0; color: #5c564d;">Rating</td><td>${rating ? `${rating} / 5` : '(not rated)'}</td></tr>
        <tr><td style="padding: 4px 12px 4px 0; color: #5c564d;">Category</td><td>${escapeHtml(category)}</td></tr>
        <tr><td style="padding: 4px 12px 4px 0; color: #5c564d;">Chapter Ref</td><td>${chapter ? `Chapter ${chapter}` : '(none)'}</td></tr>
        <tr><td style="padding: 4px 12px 4px 0; color: #5c564d;">Timestamp (UTC)</td><td>${escapeHtml(timestampIso)}</td></tr>
      </table>
      <div style="border-left: 3px solid #c04a38; padding-left: 14px; white-space: pre-wrap;">${escapeHtml(message)}</div>
    </div>
  `;

  try {
    const emailResp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [recipient],
        reply_to: email || undefined,
        subject,
        text: textBody,
        html: htmlBody,
      }),
    });

    if (!emailResp.ok) {
      console.error(
        JSON.stringify({
          event: 'review_email_delivery_failed',
          status: emailResp.status,
          category,
          chapter,
        }),
      );
      return jsonResponse(
        {
          ok: false,
          error: 'The email notification service rejected delivery. Your review was not sent.',
        },
        502,
      );
    }

    seenSubmissions.set(fingerprint, now);
    return jsonResponse(
      {
        ok: true,
        message:
          'Thank you. Your review has been delivered privately to the author and will appear on this page only if approved.',
      },
      200,
    );
  } catch {
    console.error(JSON.stringify({ event: 'review_email_network_error', category }));
    return jsonResponse(
      {
        ok: false,
        error: 'Could not connect to the email notification provider. Please try again later.',
      },
      502,
    );
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/googlef9032df4d012cb3d.html') {
      return new Response('google-site-verification: googlef9032df4d012cb3d.html', {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }
    if (url.pathname === '/api/reviews') {
      return handleReviewSubmission(request, env);
    }
    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ ok: false, error: 'Endpoint not found.' }, 404);
    }
    return env.ASSETS.fetch(request);
  },
};
