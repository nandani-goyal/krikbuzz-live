import { Router } from 'express';
import { getLeaderboard } from '../scoring/scorePredictions.js';

const router = Router({ mergeParams: true });

router.get('/', async (req, res) => {
  const { id } = req.params;
  if (id !== 'demo') {
    return res.status(404).json({ error: 'Match not found' });
  }

  const leaderboard = await getLeaderboard(id);
  res.json({ leaderboard });
});

export default router;
