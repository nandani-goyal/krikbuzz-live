import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { generateMatchScript, TEAMS } from './matchScript.js';
import { broadcastBall } from '../ws/ballSocket.js';

const MATCH_ID = 'demo';
const BALL_INTERVAL_MS = 2500;
const MAX_CYCLES_TO_KEEP = 20;

const script = generateMatchScript(20261224);

let state = {
  seq: 1,
  cycle: 1,
  scriptIndex: 0,
};

let timer = null;
let bowlingPromise = null;

export async function bowlNextBall() {
  // Serialize concurrent calls from the interval timer and manual admin endpoint.
  if (bowlingPromise) {
    return bowlingPromise;
  }

  bowlingPromise = (async () => {
    const template = script[state.scriptIndex];

    const ball = await Ball.create({
      matchId: MATCH_ID,
      seq: state.seq,
      cycle: state.cycle,
      ...template,
    });

    broadcastBall(ball.toObject());

    await Match.updateOne(
      { matchId: MATCH_ID },
      { $set: { lastSeq: state.seq, currentCycle: state.cycle } }
    );

    if (state.cycle > MAX_CYCLES_TO_KEEP) {
      await Ball.deleteMany({
        matchId: MATCH_ID,
        cycle: { $lte: state.cycle - MAX_CYCLES_TO_KEEP },
      });
    }

    state.seq += 1;
    state.scriptIndex += 1;
    if (state.scriptIndex >= script.length) {
      state.scriptIndex = 0;
      state.cycle += 1;
    }

    return ball;
  })();

  try {
    return await bowlingPromise;
  } finally {
    bowlingPromise = null;
  }
}

export async function startSimulator() {
  await Match.findOneAndUpdate(
    { matchId: MATCH_ID },
    {
      $setOnInsert: {
        matchId: MATCH_ID,
        title: `${TEAMS.home.name} vs ${TEAMS.away.name}`,
        format: 'T20',
        status: 'live',
        teams: {
          home: TEAMS.home.name,
          away: TEAMS.away.name,
        },
        currentCycle: 1,
        lastSeq: 0,
      },
    },
    { upsert: true, new: true }
  );

  const lastBall = await Ball.findOne({ matchId: MATCH_ID }).sort({ seq: -1 }).lean();
  if (lastBall) {
    state.seq = lastBall.seq + 1;
    state.scriptIndex = lastBall.seq % script.length;
    state.cycle = state.scriptIndex === 0 ? lastBall.cycle + 1 : lastBall.cycle;
  }

  if (timer) {
    clearInterval(timer);
  }

  timer = setInterval(() => {
    bowlNextBall().catch((err) => {
      console.error('Simulator error:', err.message);
    });
  }, BALL_INTERVAL_MS);
}
