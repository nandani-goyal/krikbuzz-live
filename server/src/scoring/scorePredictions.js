import { Ball } from '../models/Ball.js';
import { Prediction } from '../models/Prediction.js';

const BUCKETS = ['0-5', '6-10', '11+'];

export function getBucket(totalRuns) {
  if (totalRuns <= 5) return '0-5';
  if (totalRuns <= 10) return '6-10';
  return '11+';
}

export function scoreBucket(predictedBucket, actualBucket) {
  if (predictedBucket === actualBucket) return 10;
  const diff = Math.abs(BUCKETS.indexOf(predictedBucket) - BUCKETS.indexOf(actualBucket));
  return diff === 1 ? 3 : 0;
}

export async function settleOver(matchId, cycle, innings, over) {
  const pending = await Prediction.find({
    matchId,
    cycle,
    innings,
    over,
    settled: false,
  }).lean();

  if (pending.length === 0) {
    return false;
  }

  const balls = await Ball.find({ matchId, cycle, innings, over }).lean();
  const hasBalls = balls.length > 0;
  const totalRuns = balls.reduce(
    (sum, b) =>
      sum + b.runs + (b.extras?.wide || 0) + (b.extras?.noBall || 0) + (b.extras?.bye || 0),
    0
  );
  const actualBucket = hasBalls ? getBucket(totalRuns) : null;

  let anySettled = false;
  for (const pred of pending) {
    const points = actualBucket ? scoreBucket(pred.bucket, actualBucket) : 0;
    const result = await Prediction.updateOne(
      { _id: pred._id, settled: false },
      { $set: { points, settled: true } }
    );
    if (result.modifiedCount > 0) {
      anySettled = true;
    }
  }

  return anySettled;
}

export async function getLeaderboard(matchId) {
  const rows = await Prediction.aggregate([
    { $match: { matchId, settled: true } },
    {
      $group: {
        _id: '$userId',
        points: { $sum: '$points' },
        predictions: { $sum: 1 },
      },
    },
    { $sort: { points: -1, predictions: -1 } },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: '$user' },
    {
      $project: {
        _id: 0,
        name: '$user.name',
        points: 1,
        predictions: 1,
      },
    },
  ]);

  return rows.map((row, index) => ({
    rank: index + 1,
    name: row.name,
    points: row.points,
    predictions: row.predictions,
  }));
}

export async function settlePendingPredictions(matchId, open) {
  const pending = await Prediction.find({ matchId, settled: false }).lean();
  const seen = new Set();

  for (const pred of pending) {
    const isPast =
      pred.cycle < open.cycle ||
      (pred.cycle === open.cycle &&
        (pred.innings < open.innings ||
          (pred.innings === open.innings && pred.over < open.over)));

    if (!isPast) continue;

    const key = `${pred.cycle}:${pred.innings}:${pred.over}`;
    if (seen.has(key)) continue;
    seen.add(key);

    await settleOver(matchId, pred.cycle, pred.innings, pred.over);
  }
}
