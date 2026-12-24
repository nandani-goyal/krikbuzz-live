export function createSlidingWindowLimiter({ maxRequests = 5, windowMs = 10000 } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.user?.id || req.ip;
    const now = Date.now();
    const cutoff = now - windowMs;

    const timestamps = (hits.get(key) || []).filter((t) => t > cutoff);
    if (timestamps.length >= maxRequests) {
      hits.set(key, timestamps);
      return res.status(429).json({ error: 'Rate limit exceeded. Slow down.' });
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    next();
  };
}
