import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { Prediction } from '../models/Prediction.js';
import { getOpenOver } from '../simulator/demoSimulator.js';

const router = Router({ mergeParams: true });

const createPredictionSchema = z.object({
  innings: z.number().int().min(1).max(2),
  over: z.number().int().min(1).max(20),
  bucket: z.enum(['0-5', '6-10', '11+']),
});

router.post('/', requireAuth, async (req, res) => {
  const { id } = req.params;
  if (id !== 'demo') {
    return res.status(404).json({ error: 'Match not found' });
  }

  const parsed = createPredictionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid input',
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const { innings, over, bucket } = parsed.data;
  const open = getOpenOver();

  if (innings !== open.innings || over !== open.over) {
    return res.status(409).json({
      error: 'Over is locked or not yet open',
      open,
    });
  }

  try {
    const prediction = await Prediction.create({
      userId: req.user.id,
      matchId: id,
      cycle: open.cycle,
      innings,
      over,
      bucket,
    });

    return res.status(201).json({ prediction });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Prediction already submitted for this over' });
    }
    throw err;
  }
});

export default router;
