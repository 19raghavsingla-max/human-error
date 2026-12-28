import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleReviewSubmission, type Env } from '../../../worker/index';

const mockEnv = (overrides: Partial<Env> = {}): Env => ({
  ASSETS: { fetch: async () => new Response('ok') },
  ...overrides,
});

function postJson(body: unknown, ip = '198.51.100.1') {
  return new Request('https://humanerror.example/api/reviews', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://humanerror.example',
      'cf-connecting-ip': ip,
    },
    body: JSON.stringify(body),
  });
}

describe('worker handleReviewSubmission', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects non-POST methods and invalid categories/chapters', async () => {
    const getResp = await handleReviewSubmission(
      new Request('https://humanerror.example/api/reviews', { method: 'GET' }),
      mockEnv(),
    );
    expect(getResp.status).toBe(405);

    const badResp = await handleReviewSubmission(
      postJson(
        {
          readerName: 'Reader',
          category: 'Invalid Category',
          chapter: 150,
          message: 'A valid length review message for validation.',
          elapsedMs: 5000,
          submissionId: 'bad-1',
        },
        '198.51.100.2',
      ),
      mockEnv(),
    );
    expect(badResp.status).toBe(422);
  });

  it('returns 503 honestly when email env vars are missing', async () => {
    const resp = await handleReviewSubmission(
      postJson(
        {
          readerName: 'Reader',
          category: 'General Review',
          message: 'Thoughtful reflection on perception and memory.',
          elapsedMs: 5000,
          submissionId: 'unconf-1',
        },
        '198.51.100.3',
      ),
      mockEnv(),
    );
    expect(resp.status).toBe(503);
  });

  it('delivers email via Resend when configured and prevents duplicates', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ id: 'email_123' }), { status: 200 }),
    );
    const env = mockEnv({
      REVIEW_NOTIFICATION_EMAIL: 'author@example.com',
      RESEND_API_KEY: 're_test_key',
    });
    const payload = {
      readerName: 'Riya',
      email: 'riya@example.com',
      title: 'On Memory',
      rating: 5,
      category: 'General Review',
      chapter: 1,
      message: 'Deeply resonant opening chapter about differing memories.',
      elapsedMs: 4200,
      submissionId: 'dup-check-1',
    };

    const first = await handleReviewSubmission(postJson(payload, '198.51.100.4'), env);
    expect(first.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const dup = await handleReviewSubmission(postJson(payload, '198.51.100.4'), env);
    expect(dup.status).toBe(409);
  });

  it('silently ignores honeypot spam without calling Resend', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const resp = await handleReviewSubmission(
      postJson(
        {
          readerName: 'Bot',
          category: 'General Review',
          message: 'Buy spam links right now at example.',
          website: 'https://spam.example',
          elapsedMs: 5000,
        },
        '198.51.100.5',
      ),
      mockEnv({
        REVIEW_NOTIFICATION_EMAIL: 'author@example.com',
        RESEND_API_KEY: 're_test_key',
      }),
    );
    expect(resp.status).toBe(200);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
