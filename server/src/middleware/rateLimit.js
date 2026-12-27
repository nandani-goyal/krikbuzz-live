import { getRedisCommandClient, isRedisReady } from '../redis/client.js';

export function createSlidingWindowLimiter({ maxRequests = 5, windowMs = 10000 } = {}) {
  const hits = new Map();

  return async (req, res, next) => {
    const key = req.user?.id || req.ip;
    const now = Date.now();
    const cutoff = now - windowMs;

    if (isRedisReady()) {
      try {
        const redis = getRedisCommandClient();
        const redisKey = `krikbuzz:rl:${key}`;
        await redis.zremrangebyscore(redisKey, 0, cutoff);
        const count = await redis.zcard(redisKey);
        if (count >= maxRequests) {
          return res.status(429).json({ error: 'Rate limit exceeded. Slow down.' });
        }
        await redis.zadd(redisKey, now, `${now}-${Math.random()}`);
        await redis.pexpire(redisKey, windowMs);
        return next();
      } catch {
        // Fall back to in-memory limiter if Redis errors.
      }
    }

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
