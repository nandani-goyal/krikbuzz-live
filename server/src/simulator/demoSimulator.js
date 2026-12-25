import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { generateMatchScript, TEAMS } from './matchScript.js';
import {
  broadcastBall,
  broadcastCommentary,
  broadcastLeaderboard,
  broadcastSummary,
} from '../ws/ballSocket.js';
import { generateInningsSummary } from '../summary/inningsSummary.js';
import { sendWicketPush } from '../push/pushService.js';
import {
  getLeaderboard,
  settleOver,
  settlePendingPredictions,
} from '../scoring/scorePredictions.js';
import {
  getCachedCommentary,
  scheduleUpcomingBatch,
} from '../commentary/commentaryService.js';
import { buildTemplateCommentary } from '../commentary/templateCommentary.js';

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

export function getOpenOver() {
  if (state.scriptIndex === 0) {
    return { cycle: state.cycle, innings: 1, over: 1 };
  }

  const prev = script[state.scriptIndex - 1];
  const next = script[state.scriptIndex];

  if (prev.innings === 1 && next.innings === 2) {
    return { cycle: state.cycle, innings: 2, over: 1 };
  }

  return {
    cycle: state.cycle,
    innings: prev.innings,
    over: prev.over + 1,
  };
}

export async function bowlNextBall() {
  // Serialize concurrent calls from the interval timer and manual admin endpoint.
  if (bowlingPromise) {
    return bowlingPromise;
  }

  bowlingPromise = (async () => {
    const template = script[state.scriptIndex];
    const currentScriptIndex = state.scriptIndex;
    const cachedCommentary = await getCachedCommentary(MATCH_ID, currentScriptIndex);

    const ball = await Ball.create({
      matchId: MATCH_ID,
      seq: state.seq,
      cycle: state.cycle,
      ...template,
      commentary: cachedCommentary,
    });

    broadcastBall(ball.toObject());
    if (template.wicket?.isWicket) {
      sendWicketPush(ball.toObject()).catch(() => {});
    }
    scheduleUpcomingBatch(MATCH_ID, script, (currentScriptIndex + 1) % script.length);

    if (!cachedCommentary) {
      const fallbackText = buildTemplateCommentary(template);
      Ball.updateOne({ _id: ball._id }, { $set: { commentary: fallbackText } })
        .then(() => {
          broadcastCommentary(MATCH_ID, ball.seq, fallbackText);
        })
        .catch(() => {});
    }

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

    const currentCycle = state.cycle;
    const isLegal = template.extras.wide === 0 && template.extras.noBall === 0;

    state.seq += 1;
    state.scriptIndex += 1;
    let cycleEnded = false;
    if (state.scriptIndex >= script.length) {
      state.scriptIndex = 0;
      state.cycle += 1;
      cycleEnded = true;
    }

    const nextTemplate = script[state.scriptIndex];
    const inningsEnded = cycleEnded || nextTemplate.innings !== template.innings;
    const overCompleted = isLegal && template.totals.legalBalls % 6 === 0;

    if (overCompleted || inningsEnded) {
      const settled = await settleOver(
        MATCH_ID,
        currentCycle,
        template.innings,
        template.over
      );
      if (settled) {
        const leaderboard = await getLeaderboard(MATCH_ID);
        broadcastLeaderboard(MATCH_ID, leaderboard);
      }
    }

    if (inningsEnded) {
      generateInningsSummary(MATCH_ID, currentCycle, template.innings)
        .then((summary) => {
          if (summary) broadcastSummary(MATCH_ID, summary);
        })
        .catch(() => {});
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

  await settlePendingPredictions(MATCH_ID, getOpenOver());

  if (timer) {
    clearInterval(timer);
  }

  timer = setInterval(() => {
    bowlNextBall().catch((err) => {
      console.error('Simulator error:', err.message);
    });
  }, BALL_INTERVAL_MS);
}
