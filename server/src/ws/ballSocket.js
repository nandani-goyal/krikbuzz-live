import { WebSocketServer, WebSocket } from 'ws';
import { Ball } from '../models/Ball.js';

const clients = new Set();

function serializeBall(ball) {
  return JSON.stringify({
    type: 'ball',
    seq: ball.seq,
    ball,
  });
}

export function broadcastBall(ball) {
  const payload = serializeBall(ball);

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

export function setupBallSocket(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', async (ws, req) => {
    const url = new URL(req.url, 'http://localhost');
    const matchId = url.searchParams.get('matchId') || 'demo';
    const rawSince = url.searchParams.get('since');
    const since = rawSince === null ? 0 : Number(rawSince);

    if (!Number.isInteger(since) || since < 0) {
      ws.close(1008, 'since must be a non-negative integer');
      return;
    }

    const client = {
      ws,
      matchId,
      state: 'replaying',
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

    try {
      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: since },
      })
        .sort({ seq: 1 })
        .lean();

      let lastSentSeq = since;

      for (const ball of missedBalls) {
        if (ws.readyState !== WebSocket.OPEN) return;
        ws.send(serializeBall(ball));
        lastSentSeq = ball.seq;
      }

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
