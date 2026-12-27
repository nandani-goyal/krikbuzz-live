import crypto from 'node:crypto';
import Redis from 'ioredis';
import { env } from '../config/env.js';

export const INSTANCE_ID = crypto.randomUUID();
export const EVENTS_CHANNEL = 'krikbuzz:events';

let cmdClient = null;
let pubClient = null;
let subClient = null;
let redisReady = false;

const RENEW_LUA = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("pexpire", KEYS[1], ARGV[2])
else
  return 0
end
`;

const RELEASE_LUA = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
else
  return 0
end
`;

export function isRedisEnabled() {
  return Boolean(env.REDIS_URL);
}

export function isRedisReady() {
  return Boolean(cmdClient && redisReady);
}

export function getRedisCommandClient() {
  return cmdClient;
}

export async function initRedis({ onEvent, onReconnect } = {}) {
  if (!env.REDIS_URL) return false;

  const opts = {
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => Math.min(times * 250, 2000),
  };

  cmdClient = new Redis(env.REDIS_URL, opts);
  pubClient = new Redis(env.REDIS_URL, opts);
  subClient = new Redis(env.REDIS_URL, opts);

  let hadConnectedOnce = false;

  cmdClient.on('ready', () => {
    redisReady = true;
    if (hadConnectedOnce && onReconnect) {
      onReconnect();
    }
    hadConnectedOnce = true;
  });

  cmdClient.on('close', () => {
    redisReady = false;
  });

  cmdClient.on('error', () => {
    redisReady = false;
  });

  pubClient.on('error', () => {});
  subClient.on('error', () => {});

  await subClient.subscribe(EVENTS_CHANNEL);
  subClient.on('message', (_channel, raw) => {
    if (!onEvent) return;
    try {
      onEvent(JSON.parse(raw));
    } catch {
      // Ignore malformed pub/sub messages.
    }
  });

  return true;
}

export async function acquireLock(key, ownerId, ttlMs) {
  if (!isRedisReady()) return false;
  const res = await cmdClient.set(key, ownerId, 'PX', ttlMs, 'NX');
  return res === 'OK';
}

export async function renewLock(key, ownerId, ttlMs) {
  if (!isRedisReady()) return false;
  const res = await cmdClient.eval(RENEW_LUA, 1, key, ownerId, ttlMs);
  return res === 1;
}

export async function releaseLock(key, ownerId) {
  if (!isRedisReady()) return false;
  const res = await cmdClient.eval(RELEASE_LUA, 1, key, ownerId);
  return res === 1;
}

export async function publishEvent(event) {
  if (!pubClient || !isRedisReady()) return false;
  await pubClient.publish(EVENTS_CHANNEL, JSON.stringify(event));
  return true;
}
