import * as webpush from 'web-push';
import { env } from '../config/env.js';
import { PushSubscription } from '../models/PushSubscription.js';

const COOLDOWN_MS = 2 * 60 * 1000;

let configured = false;
if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
  configured = true;
}

export function isPushConfigured() {
  return configured;
}

export async function sendWicketPush(ball) {
  if (!configured || !ball?.wicket?.isWicket) return;

  const subs = await PushSubscription.find().lean();
  const now = Date.now();
  const payload = JSON.stringify({
    title: 'WICKET! Krikbuzz Live',
    body: `${ball.bowler} dismisses ${ball.batter} (${ball.totals.runs}/${ball.totals.wickets})`,
    url: '/',
  });

  await Promise.all(
    subs.map(async (sub) => {
      if (sub.lastSentAt && now - new Date(sub.lastSentAt).getTime() < COOLDOWN_MS) {
        return;
      }

      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          payload
        );
        console.log(`[Push] Sent wicket alert to user=${sub.userId}`);
        await PushSubscription.updateOne(
          { _id: sub._id },
          { $set: { lastSentAt: new Date(now) } }
        );
      } catch (err) {
        console.error(`[Push] Send failed status=${err.statusCode || 'unknown'} user=${sub.userId}`);
        if (err.statusCode === 404 || err.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: sub._id });
        }
      }
    })
  );
}
