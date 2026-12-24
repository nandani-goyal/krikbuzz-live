import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { createSlidingWindowLimiter } from '../middleware/rateLimit.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { moderateChat } from '../moderation/moderateChat.js';
import { broadcastChat } from '../ws/ballSocket.js';

const router = Router({ mergeParams: true });
const chatLimiter = createSlidingWindowLimiter({ maxRequests: 5, windowMs: 10000 });

const chatSchema = z.object({
  text: z.string().trim().min(1).max(300),
});

router.get('/', async (req, res) => {
  const { id } = req.params;
  if (id !== 'demo') {
    return res.status(404).json({ error: 'Match not found' });
  }

  const messages = await ChatMessage.find({ matchId: id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.json({ messages: messages.reverse() });
});

router.post('/', requireAuth, chatLimiter, async (req, res) => {
  const { id } = req.params;
  if (id !== 'demo') {
    return res.status(404).json({ error: 'Match not found' });
  }

  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid input',
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const mod = await moderateChat(parsed.data.text);
  if (!mod.allowed) {
    return res.status(422).json({ error: mod.reason });
  }

  const message = await ChatMessage.create({
    matchId: id,
    userId: req.user.id,
    name: req.user.name,
    text: parsed.data.text,
  });

  const payload = {
    id: message._id.toString(),
    matchId: message.matchId,
    name: message.name,
    text: message.text,
    createdAt: message.createdAt,
  };

  broadcastChat(id, payload);
  res.status(201).json({ message: payload });
});

export default router;
