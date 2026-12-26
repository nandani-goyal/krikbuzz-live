import http from 'node:http';
import mongoose from 'mongoose';
import { WebSocket } from 'ws';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';

vi.mock('../src/llm/client.js', () => ({
  generateText: vi.fn(async ({ systemPrompt }) => {
    if (systemPrompt.includes('intent classifier')) {
      return JSON.stringify({ intent: 'score', player: null, team: null });
    }
    if (systemPrompt.includes('chat moderator')) {
      return 'ALLOW';
    }
    return JSON.stringify([]);
  }),
}));

import { app } from '../src/index.js';
import { setupBallSocket } from '../src/ws/ballSocket.js';
import { seedAdmin } from '../src/seed/admin.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Match } from '../src/models/Match.js';
import { Ball } from '../src/models/Ball.js';
import { Prediction } from '../src/models/Prediction.js';
import { ChatMessage } from '../src/models/ChatMessage.js';
import { bowlNextBall, getOpenOver } from '../src/simulator/demoSimulator.js';

let server;
let baseUrl;
let wsBaseUrl;
let fanToken;
let adminToken;

function testDbUri(uri) {
  const idx = uri.indexOf('?');
  const base = idx === -1 ? uri : uri.slice(0, idx);
  const query = idx === -1 ? '' : uri.slice(idx);
  const replaced = base.replace(/\/[^/]*$/, '/krikbuzz_contract_test');
  return `${replaced}${query}`;
}

beforeAll(async () => {
  await mongoose.connect(testDbUri(env.MONGODB_URI));
  await Promise.all([
    User.deleteMany({}),
    Match.deleteMany({}),
    Ball.deleteMany({}),
    Prediction.deleteMany({}),
    ChatMessage.deleteMany({}),
  ]);

  await Match.create({
    matchId: 'demo',
    title: 'Mumbai Mavericks vs Chennai Chargers',
    format: 'T20',
    status: 'live',
    teams: { home: 'Mumbai Mavericks', away: 'Chennai Chargers' },
  });
  await seedAdmin();

  server = http.createServer(app);
  setupBallSocket(server);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
  wsBaseUrl = `ws://127.0.0.1:${port}`;
}, 20000);

afterAll(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

describe('Krikbuzz Live contract tests', () => {
  it('GET /api/health returns { status: "ok" }', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('POST /api/auth/signup creates a fan and POST /api/auth/login logs in fan and admin', async () => {
    const signup = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'fan@test.com', password: 'password123', name: 'Fan' }),
    });
    expect(signup.status).toBe(201);
    const signupData = await signup.json();
    expect(signupData.token).toBeTypeOf('string');
    expect(signupData.user).toMatchObject({ email: 'fan@test.com', name: 'Fan', role: 'fan' });
    fanToken = signupData.token;

    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }),
    });
    expect(adminLogin.status).toBe(200);
    const adminData = await adminLogin.json();
    expect(adminData.user.role).toBe('admin');
    adminToken = adminData.token;
  });

  it('POST /api/matches/demo/simulate enforces 401, 403 for fan, and 201 for admin', async () => {
    const noAuth = await fetch(`${baseUrl}/api/matches/demo/simulate`, { method: 'POST' });
    expect(noAuth.status).toBe(401);

    const fanRes = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${fanToken}` },
    });
    expect(fanRes.status).toBe(403);

    const adminRes = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(adminRes.status).toBe(201);
    const data = await adminRes.json();
    expect(data.ball).toMatchObject({ matchId: 'demo', seq: 1 });
  });

  it('GET /api/matches and GET /api/matches/demo/balls?since=0 return expected shapes', async () => {
    const matchesRes = await fetch(`${baseUrl}/api/matches`);
    expect(matchesRes.status).toBe(200);
    const matchesData = await matchesRes.json();
    expect(Array.isArray(matchesData.matches)).toBe(true);

    const ballsRes = await fetch(`${baseUrl}/api/matches/demo/balls?since=0`);
    expect(ballsRes.status).toBe(200);
    const ballsData = await ballsRes.json();
    expect(ballsData.balls.length).toBeGreaterThanOrEqual(1);
  });

  it('POST /api/matches/demo/predictions handles open, duplicate (409), and locked (409)', async () => {
    const open = getOpenOver();
    const res1 = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanToken}` },
      body: JSON.stringify({ innings: open.innings, over: open.over, bucket: '6-10' }),
    });
    expect(res1.status).toBe(201);

    const dup = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanToken}` },
      body: JSON.stringify({ innings: open.innings, over: open.over, bucket: '0-5' }),
    });
    expect(dup.status).toBe(409);

    const locked = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanToken}` },
      body: JSON.stringify({ innings: 1, over: 1, bucket: '0-5' }),
    });
    expect(locked.status).toBe(409);
  });

  it('GET /api/matches/demo/leaderboard returns { leaderboard }', async () => {
    const res = await fetch(`${baseUrl}/api/matches/demo/leaderboard`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data.leaderboard)).toBe(true);
  });

  it('POST /api/matches/demo/chat enforces 422 on abuse and 429 on rate limit', async () => {
    const abuse = await fetch(`${baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanToken}` },
      body: JSON.stringify({ text: 'you are an idiot' }),
    });
    expect(abuse.status).toBe(422);

    for (let i = 0; i < 4; i += 1) {
      const ok = await fetch(`${baseUrl}/api/matches/demo/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanToken}` },
        body: JSON.stringify({ text: `nice shot ${i}` }),
      });
      expect(ok.status).toBe(201);
    }

    const limited = await fetch(`${baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanToken}` },
      body: JSON.stringify({ text: 'sixth message' }),
    });
    expect(limited.status).toBe(429);

    const list = await fetch(`${baseUrl}/api/matches/demo/chat`);
    expect(list.status).toBe(200);
    const listData = await list.json();
    expect(listData.messages.length).toBe(4);
  });

  it('POST /api/matches/demo/ask returns { answer } using mocked LLM', async () => {
    const res = await fetch(`${baseUrl}/api/matches/demo/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanToken}` },
      body: JSON.stringify({ question: 'What is the score?' }),
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.answer).toBeTypeOf('string');
  });

  it('WS /ws?matchId=demo&since=0 replays missed balls in order', async () => {
    await bowlNextBall();
    const received = [];

    await new Promise((resolve, reject) => {
      const ws = new WebSocket(`${wsBaseUrl}/ws?matchId=demo&since=0`);
      ws.on('message', (raw) => {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'ball') received.push(msg.seq);
        if (received.length >= 2) {
          ws.close();
          resolve();
        }
      });
      ws.on('error', reject);
      setTimeout(() => {
        ws.close();
        resolve();
      }, 3000);
    });

    expect(received).toEqual([1, 2]);
  });

  it('predictions, chat, and ask return 401 without a token', async () => {
    const pred = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ innings: 1, over: 2, bucket: '0-5' }),
    });
    expect(pred.status).toBe(401);

    const chat = await fetch(`${baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'hello' }),
    });
    expect(chat.status).toBe(401);

    const ask = await fetch(`${baseUrl}/api/matches/demo/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'What is the score?' }),
    });
    expect(ask.status).toBe(401);
  });
});
