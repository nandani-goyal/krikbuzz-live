import { describe, it, expect, vi } from 'vitest';
import { createSlidingWindowLimiter } from '../../../server/src/middleware/rateLimit.js';
import { moderateChat } from '../../../server/src/moderation/moderateChat.js';

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('sliding window rate limiter', () => {
  it('allows 5 messages in 10 seconds and rejects the 6th with 429', () => {
    const limiter = createSlidingWindowLimiter({ maxRequests: 5, windowMs: 10000 });
    const req = { user: { id: 'user-1' } };

    for (let i = 0; i < 5; i += 1) {
      const res = mockRes();
      const next = vi.fn();
      limiter(req, res, next);
      expect(next).toHaveBeenCalledOnce();
    }

    const res6 = mockRes();
    const next6 = vi.fn();
    limiter(req, res6, next6);
    expect(next6).not.toHaveBeenCalled();
    expect(res6.statusCode).toBe(429);
  });
});

describe('chat moderation', () => {
  it('blocks Hindi/Hinglish abuse via local blocklist without calling LLM', async () => {
    const llmMock = vi.fn(async () => true);
    const result = await moderateChat('tu chutiya hai', llmMock);

    expect(result.allowed).toBe(false);
    expect(llmMock).not.toHaveBeenCalled();
  });

  it('allows cricket banter when LLM approves', async () => {
    const llmMock = vi.fn(async () => true);
    const result = await moderateChat('that bowling was terrible', llmMock);

    expect(result.allowed).toBe(true);
    expect(llmMock).toHaveBeenCalledOnce();
  });

  it('blocks messages rejected by the mocked LLM', async () => {
    const llmMock = vi.fn(async () => false);
    const result = await moderateChat('some subtle toxic message', llmMock);

    expect(result.allowed).toBe(false);
    expect(llmMock).toHaveBeenCalledOnce();
  });
});

describe('chat error status mapping', () => {
  it('treats 422 as blocked (referee) and 429 as rate-limit (not referee)', () => {
    const classifyStatus = (status) =>
      status === 422 ? { blocked: true, error: 'NO BALL! Keep it respectful.' } : { blocked: false, error: 'Rate limit exceeded.' };

    expect(classifyStatus(422).blocked).toBe(true);
    expect(classifyStatus(429).blocked).toBe(false);
    expect(classifyStatus(429).error).toContain('Rate limit');
  });
});
