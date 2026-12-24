import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import authRoutes from './routes/auth.js';
import matchRoutes from './routes/matches.js';
import { seedAdmin } from './seed/admin.js';
import { startSimulator } from './simulator/demoSimulator.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/matches', matchRoutes);

async function start() {
  await mongoose.connect(env.MONGODB_URI);
  console.log('Connected to MongoDB');

  await seedAdmin();
  await startSimulator();

  app.listen(env.PORT, () => {
    console.log(`Server listening on http://localhost:${env.PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
