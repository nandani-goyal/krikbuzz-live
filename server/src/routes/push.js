import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { env } from '../config/env.js';
import { PushSubscription } from '../models/PushSubscription.js';

const router = Router();

const subscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

router.get('/vapid-key', (_req, res) => {
  res.json({ publicKey: env.VAPID_PUBLIC_KEY || null });
});

router.get('/status', requireAuth, async (req, res) => {
  const count = await PushSubscription.countDocuments({ userId: req.user.id });
  res.json({ subscribed: count > 0 });
});

router.post('/subscribe', requireAuth, async (req, res) => {
  const parsed = subscriptionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid push subscription' });
  }

  await PushSubscription.findOneAndUpdate(
    { endpoint: parsed.data.endpoint },
    {
      $set: {
        userId: req.user.id,
        endpoint: parsed.data.endpoint,
        keys: parsed.data.keys,
      },
    },
    { upsert: true, new: true }
  );

  console.log(`[Push] Subscribed user=${req.user.id}`);
  res.status(201).json({ ok: true });
});

router.delete('/subscribe', requireAuth, async (req, res) => {
  await PushSubscription.deleteMany({ userId: req.user.id });
  res.json({ ok: true });
});

export default router;
