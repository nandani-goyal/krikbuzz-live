import { Router } from 'express';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { bowlNextBall } from '../simulator/demoSimulator.js';

const router = Router();

router.get('/', async (_req, res) => {
  const matches = await Match.find().sort({ createdAt: 1 }).lean();
  res.json({ matches });
});

router.get('/:id/balls', async (req, res) => {
  const { id } = req.params;
  const rawSince = req.query.since;
  const since = rawSince === undefined ? 0 : Number(rawSince);

  if (!Number.isInteger(since) || since < 0) {
    return res.status(400).json({ error: 'since must be a non-negative integer' });
  }

  const balls = await Ball.find({
    matchId: id,
    seq: { $gt: since },
  })
    .sort({ seq: 1 })
    .lean();

  res.json({ balls });
});

router.post('/:id/simulate', requireAuth, requireRole('admin'), async (req, res) => {
  const { id } = req.params;
  if (id !== 'demo') {
    return res.status(404).json({ error: 'Match not found' });
  }

  const ball = await bowlNextBall();
  res.status(201).json({ ball });
});

export default router;
