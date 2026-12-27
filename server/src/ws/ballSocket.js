import { WebSocketServer, WebSocket } from 'ws';
import { Ball } from '../models/Ball.js';
import { isRedisEnabled, isRedisReady, publishEvent } from '../redis/client.js';

const clients = new Set();
const MAX_CACHE_SIZE = 300;
const CHUNK_SIZE = 50;
const recentSerialized = [];
const lastDeliveredByMatch = new Map();

let deliveryLock = Promise.resolve();

function serializeBall(ball) {
  return JSON.stringify({
    type: 'ball',
    seq: ball.seq,
    ball,
  });
}

function cacheSerialized(matchId, seq, payload) {
  if (recentSerialized.some((c) => c.matchId === matchId && c.seq === seq)) {
    return;
  }
  recentSerialized.push({ matchId, seq, payload });
  if (recentSerialized.length > MAX_CACHE_SIZE) {
    recentSerialized.shift();
  }
}

function fanOutBallPayload(matchId, seq, payload) {
  for (const client of clients) {
    if (client.matchId !== matchId || client.ws.readyState !== WebSocket.OPEN) {
      continue;
    }
    if (client.state === 'replaying') {
      client.buffer.push({ seq, payload });
    } else {
      client.ws.send(payload);
    }
  }
}

function fanOutRaw(matchId, payload) {
  for (const client of clients) {
    if (client.matchId !== matchId || client.ws.readyState !== WebSocket.OPEN) {
      continue;
    }
    client.ws.send(payload);
  }
}

export function deliverBallLocally(ball) {
  deliveryLock = deliveryLock
    .then(async () => {
      const lastSeq = lastDeliveredByMatch.get(ball.matchId) || 0;
      if (ball.seq <= lastSeq) {
        return;
      }

      if (lastSeq > 0 && ball.seq > lastSeq + 1) {
        const missing = await Ball.find({
          matchId: ball.matchId,
          seq: { $gt: lastSeq, $lt: ball.seq },
        })
          .sort({ seq: 1 })
          .lean();

        for (const m of missing) {
          const p = serializeBall(m);
          cacheSerialized(m.matchId, m.seq, p);
          fanOutBallPayload(m.matchId, m.seq, p);
          lastDeliveredByMatch.set(m.matchId, m.seq);
        }
      }

      const payload = serializeBall(ball);
      cacheSerialized(ball.matchId, ball.seq, payload);
      fanOutBallPayload(ball.matchId, ball.seq, payload);
      lastDeliveredByMatch.set(ball.matchId, ball.seq);
    })
    .catch(() => {});

  return deliveryLock;
}

export async function syncMissedFromDb(matchId = 'demo') {
  const lastSeq = lastDeliveredByMatch.get(matchId) || 0;
  const newer = await Ball.find({
    matchId,
    seq: { $gt: lastSeq },
  })
    .sort({ seq: 1 })
    .lean();

  for (const ball of newer) {
    await deliverBallLocally(ball);
  }
}

export function handleRedisEvent(event) {
  if (!event || !event.type) return;

  if (event.type === 'ball' && event.ball) {
    deliverBallLocally(event.ball);
    return;
  }

  const payload = JSON.stringify(event);
  if (event.matchId) {
    fanOutRaw(event.matchId, payload);
  }
}

export function broadcastBall(ball) {
  if (isRedisEnabled() && isRedisReady()) {
    publishEvent({ type: 'ball', matchId: ball.matchId, ball }).catch(() => {
      deliverBallLocally(ball);
    });
    return;
  }
  deliverBallLocally(ball);
}

export function broadcastLeaderboard(matchId, leaderboard) {
  const event = { type: 'leaderboard', matchId, leaderboard };
  if (isRedisEnabled() && isRedisReady()) {
    publishEvent(event).catch(() => fanOutRaw(matchId, JSON.stringify(event)));
    return;
  }
  fanOutRaw(matchId, JSON.stringify(event));
}

export function broadcastChat(matchId, message) {
  const event = { type: 'chat', matchId, message };
  if (isRedisEnabled() && isRedisReady()) {
    publishEvent(event).catch(() => fanOutRaw(matchId, JSON.stringify(event)));
    return;
  }
  fanOutRaw(matchId, JSON.stringify(event));
}

export function broadcastCommentary(matchId, ballSeq, text) {
  const event = { type: 'commentary', matchId, ballSeq, text };
  if (isRedisEnabled() && isRedisReady()) {
    publishEvent(event).catch(() => fanOutRaw(matchId, JSON.stringify(event)));
    return;
  }
  fanOutRaw(matchId, JSON.stringify(event));
}

export function broadcastSummary(matchId, summary) {
  const event = { type: 'summary', matchId, summary };
  if (isRedisEnabled() && isRedisReady()) {
    publishEvent(event).catch(() => fanOutRaw(matchId, JSON.stringify(event)));
    return;
  }
  fanOutRaw(matchId, JSON.stringify(event));
}

async function sendChunked(ws, payloads) {
  for (let i = 0; i < payloads.length; i += CHUNK_SIZE) {
    if (ws.readyState !== WebSocket.OPEN) return;
    const chunk = payloads.slice(i, i + CHUNK_SIZE);
    for (const payload of chunk) {
      if (ws.readyState !== WebSocket.OPEN) return;
      ws.send(payload);
    }
    if (i + CHUNK_SIZE < payloads.length || ws.bufferedAmount > 64 * 1024) {
      await new Promise((r) => setImmediate(r));
    }
  }
}

export function setupBallSocket(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', async (ws, req) => {
    const url = new URL(req.url, 'http://localhost');
    const matchId = url.searchParams.get('matchId') || 'demo';
    const rawSince = url.searchParams.get('since');

    const client = {
      ws,
      matchId,
      state: rawSince === null ? 'live' : 'replaying',
      buffer: [],
      isAlive: true,
    };

    clients.add(client);

    ws.on('pong', () => {
      client.isAlive = true;
    });

    ws.on('close', () => {
      clients.delete(client);
    });

    if (rawSince === null) {
      return;
    }

    const since = Number(rawSince);
    if (!Number.isInteger(since) || since < 0) {
      ws.close(1008, 'since must be a non-negative integer');
      return;
    }

    try {
      const oldestCached = recentSerialized.find((c) => c.matchId === matchId);
      let payloads = [];
      let lastSentSeq = since;

      if (oldestCached && since >= oldestCached.seq - 1) {
        const cached = recentSerialized.filter((c) => c.matchId === matchId && c.seq > since);
        payloads = cached.map((c) => c.payload);
        if (cached.length > 0) {
          lastSentSeq = cached[cached.length - 1].seq;
        }
      } else {
        const missedBalls = await Ball.find({
          matchId,
          seq: { $gt: since },
        })
          .sort({ seq: 1 })
          .lean();

        payloads = missedBalls.map((b) => serializeBall(b));
        if (missedBalls.length > 0) {
          lastSentSeq = missedBalls[missedBalls.length - 1].seq;
        }
      }

      await sendChunked(ws, payloads);

      for (const item of client.buffer) {
        if (ws.readyState !== WebSocket.OPEN) return;
        if (item.seq > lastSentSeq) {
          ws.send(item.payload);
          lastSentSeq = item.seq;
        }
      }

      client.buffer = [];
      client.state = 'live';
    } catch {
      ws.close(1011, 'Failed to replay missed balls');
    }
  });

  const heartbeat = setInterval(() => {
    for (const client of clients) {
      if (!client.isAlive) {
        client.ws.terminate();
        clients.delete(client);
        continue;
      }
      client.isAlive = false;
      client.ws.ping();
    }
  }, 30000);

  // If Redis is configured but currently down, poll MongoDB so connected clients still get every ball.
  const dbFallbackPoller = setInterval(() => {
    if (isRedisEnabled() && !isRedisReady() && clients.size > 0) {
      syncMissedFromDb('demo').catch(() => {});
    }
  }, 1500);

  wss.on('close', () => {
    clearInterval(heartbeat);
    clearInterval(dbFallbackPoller);
  });

  return wss;
}
