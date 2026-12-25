import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { createSlidingWindowLimiter } from '../middleware/rateLimit.js';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { classifyQuestion } from '../ask/classifyQuestion.js';
import { answerFromBalls } from '../ask/answerQuestion.js';

const router = Router({ mergeParams: true });
const askLimiter = createSlidingWindowLimiter({ maxRequests: 5, windowMs: 10000 });

const askSchema = z.object({
  question: z.string().trim().min(1).max(300),
});

router.post('/', requireAuth, askLimiter, async (req, res) => {
  const { id } = req.params;
  if (id !== 'demo') {
    return res.status(404).json({ error: 'Match not found' });
  }

  const parsed = askSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid question' });
  }

  const match = await Match.findOne({ matchId: id }).lean();
  const cycle = match?.currentCycle ?? 1;
  const balls = await Ball.find({ matchId: id, cycle }).sort({ seq: 1 }).lean();

  const classified = await classifyQuestion(parsed.data.question);
  const answer = answerFromBalls(classified, balls);

  res.json({ answer });
});

export default router;
