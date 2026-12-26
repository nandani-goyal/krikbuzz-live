import { WebSocketServer, WebSocket } from 'ws';
import { Ball } from '../models/Ball.js';

const clients = new Set();
const MAX_CACHE_SIZE = 300;
const CHUNK_SIZE = 50;
const recentSerialized = [];

function serializeBall(ball) {
  return JSON.stringify({
    type: 'ball',
    seq: ball.seq,
    ball,
  });
}

function cacheSerialized(matchId, seq, payload) {
  recentSerialized.push({ matchId, seq, payload });
  if (recentSerialized.length > MAX_CACHE_SIZE) {
    recentSerialized.shift();
  }
}

export function broadcastBall(ball) {
  const payload = serializeBall(ball);
  cacheSerialized(ball.matchId, ball.seq, payload);

  for (const client of clients) {
    if (client.matchId !== ball.matchId || client.ws.readyState !== WebSocket.OPEN) {
      continue;
    }

    if (client.state === 'replaying') {
      client.buffer.push({ seq: ball.seq, payload });
    } else {
      client.ws.send(payload);
    }
  }
}

export function broadcastLeaderboard(matchId, leaderboard) {
  const payload = JSON.stringify({
    type: 'leaderboard',
    leaderboard,
  });

  for (const client of clients) {
    if (client.matchId !== matchId || client.ws.readyState !== WebSocket.OPEN) {
      continue;
    }
    client.ws.send(payload);
  }
}

export function broadcastChat(matchId, message) {
  const payload = JSON.stringify({
    type: 'chat',
    message,
  });

  for (const client of clients) {
    if (client.matchId !== matchId || client.ws.readyState !== WebSocket.OPEN) {
      continue;
    }
    client.ws.send(payload);
  }
}

export function broadcastCommentary(matchId, ballSeq, text) {
  const payload = JSON.stringify({
    type: 'commentary',
    ballSeq,
    text,
  });

  for (const client of clients) {
    if (client.matchId !== matchId || client.ws.readyState !== WebSocket.OPEN) {
      continue;
    }
    client.ws.send(payload);
  }
}

export function broadcastSummary(matchId, summary) {
  const payload = JSON.stringify({
    type: 'summary',
    summary,
  });

  for (const client of clients) {
    if (client.matchId !== matchId || client.ws.readyState !== WebSocket.OPEN) {
      continue;
    }
    client.ws.send(payload);
  }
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

  wss.on('close', () => {
    clearInterval(heartbeat);
  });

  return wss;
}
