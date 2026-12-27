import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import authRoutes from './routes/auth.js';
import matchRoutes from './routes/matches.js';
import predictionRoutes from './routes/predictions.js';
import leaderboardRoutes from './routes/leaderboard.js';
import chatRoutes from './routes/chat.js';
import askRoutes from './routes/ask.js';
import pushRoutes from './routes/push.js';
import { seedAdmin } from './seed/admin.js';
import { startSimulator } from './simulator/demoSimulator.js';
import {
  handleRedisEvent,
  setupBallSocket,
  syncMissedFromDb,
} from './ws/ballSocket.js';
import { initRedis } from './redis/client.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/matches/:id/predictions', predictionRoutes);
app.use('/api/matches/:id/leaderboard', leaderboardRoutes);
app.use('/api/matches/:id/chat', chatRoutes);
app.use('/api/matches/:id/ask', askRoutes);
app.use('/api/push', pushRoutes);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../../client/dist');

if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

async function start() {
  await mongoose.connect(env.MONGODB_URI);
  console.log('Connected to MongoDB');

  await initRedis({
    onEvent: handleRedisEvent,
    onReconnect: () => {
      syncMissedFromDb('demo').catch(() => {});
    },
  });

  await seedAdmin();
  await startSimulator();

  const server = http.createServer(app);
  setupBallSocket(server);

  server.listen(env.PORT, () => {
    console.log(`Server listening on http://localhost:${env.PORT}`);
  });
}

export { app };

if (process.env.NODE_ENV !== 'test') {
  start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
