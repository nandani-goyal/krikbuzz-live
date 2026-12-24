import { describe, it, expect, vi } from 'vitest';
import { requireRole } from '../../../server/src/middleware/auth.js';

function mockRes() {
  const res = {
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
  return res;
}

describe('requireRole middleware', () => {
  it('allows a user with the matching role', () => {
    const middleware = requireRole('admin');
    const req = { user: { role: 'admin' } };
    const res = mockRes();
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(res.statusCode).toBe(200);
  });

  it('rejects a fan accessing an admin-only route with 403', () => {
    const middleware = requireRole('admin');
    const req = { user: { role: 'fan' } };
    const res = mockRes();
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({ error: 'Forbidden' });
  });
});
