// Mulberry32 PRNG so the match script is identical on every server start.
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TEAMS = {
  home: {
    name: 'Mumbai Mavericks',
    batters: [
      'R. Sharma', 'I. Kishan', 'S. Yadav', 'T. Varma', 'H. Pandya',
      'T. David', 'N. Wadhera', 'P. Chawla', 'J. Bumrah', 'G. Coetzee', 'A. Madhwal',
    ],
    bowlers: ['J. Bumrah', 'G. Coetzee', 'A. Madhwal', 'H. Pandya', 'P. Chawla'],
  },
  away: {
    name: 'Chennai Chargers',
    batters: [
      'R. Gaikwad', 'D. Conway', 'A. Rahane', 'S. Dube', 'D. Mitchell',
      'R. Jadeja', 'M. Dhoni', 'S. Thakur', 'D. Chahar', 'M. Theekshana', 'M. Pathirana',
    ],
    bowlers: ['D. Chahar', 'S. Thakur', 'M. Theekshana', 'R. Jadeja', 'M. Pathirana'],
  },
};

const WICKET_KINDS = ['bowled', 'caught', 'lbw', 'caught', 'run out'];

function formatOvers(legalBalls) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function pickBowler(bowlers, bowlerBalls, lastBowler, rng) {
  const eligible = bowlers.filter((b) => b !== lastBowler && (bowlerBalls[b] || 0) < 24);
  const pool = eligible.length > 0 ? eligible : bowlers.filter((b) => b !== lastBowler);
  return pool[Math.floor(rng() * pool.length)];
}

function simulateInnings(inningsNumber, battingTeam, bowlingTeam, target, rng) {
  const balls = [];
  let strikerIndex = 0;
  let nonStrikerIndex = 1;
  let nextBatterIndex = 2;

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;

  const bowlerBalls = {};
  let lastBowler = null;
  let currentBowler = pickBowler(bowlingTeam.bowlers, bowlerBalls, lastBowler, rng);

  while (wickets < 10 && legalBalls < 120) {
    if (target !== null && runs >= target) {
      break;
    }

    const over = Math.floor(legalBalls / 6) + 1;
    const batter = battingTeam.batters[strikerIndex];
    const nonStriker = battingTeam.batters[nonStrikerIndex];

    const roll = rng();
    let batRuns = 0;
    const extras = { wide: 0, noBall: 0, bye: 0 };
    const wicket = { isWicket: false, kind: null, playerOut: null };
    let isLegal = true;

    if (roll < 0.05) {
      extras.wide = 1;
      runs += 1;
      isLegal = false;
    } else if (roll < 0.08) {
      extras.noBall = 1;
      batRuns = rng() < 0.35 ? 1 : 0;
      runs += 1 + batRuns;
      isLegal = false;
    } else if (roll < 0.11) {
      extras.bye = rng() < 0.7 ? 1 : 2;
      runs += extras.bye;
    } else if (roll < 0.16) {
      wicket.isWicket = true;
      wicket.kind = WICKET_KINDS[Math.floor(rng() * WICKET_KINDS.length)];
      wicket.playerOut = batter;
      wickets += 1;
    } else {
      const r = rng();
      if (r < 0.36) batRuns = 0;
      else if (r < 0.68) batRuns = 1;
      else if (r < 0.8) batRuns = 2;
      else if (r < 0.83) batRuns = 3;
      else if (r < 0.94) batRuns = 4;
      else batRuns = 6;
      runs += batRuns;
    }

    if (isLegal) {
      legalBalls += 1;
      bowlerBalls[currentBowler] = (bowlerBalls[currentBowler] || 0) + 1;
    }

    balls.push({
      innings: inningsNumber,
      over,
      batter,
      nonStriker,
      bowler: currentBowler,
      runs: batRuns,
      extras,
      wicket,
      totals: {
        runs,
        wickets,
        legalBalls,
        overs: formatOvers(legalBalls),
      },
      commentary: null,
    });

    if (wicket.isWicket && wickets < 10 && nextBatterIndex < battingTeam.batters.length) {
      strikerIndex = nextBatterIndex;
      nextBatterIndex += 1;
    } else {
      const runningRuns = batRuns + extras.bye;
      if (runningRuns % 2 === 1) {
        [strikerIndex, nonStrikerIndex] = [nonStrikerIndex, strikerIndex];
      }
    }

    if (isLegal && legalBalls % 6 === 0 && wickets < 10 && legalBalls < 120) {
      [strikerIndex, nonStrikerIndex] = [nonStrikerIndex, strikerIndex];
      lastBowler = currentBowler;
      currentBowler = pickBowler(bowlingTeam.bowlers, bowlerBalls, lastBowler, rng);
    }
  }

  return { balls, totalRuns: runs };
}

export function generateMatchScript(seed = 20261224) {
  const rng = createRng(seed);
  const firstInnings = simulateInnings(1, TEAMS.home, TEAMS.away, null, rng);
  const target = firstInnings.totalRuns + 1;
  const secondInnings = simulateInnings(2, TEAMS.away, TEAMS.home, target, rng);

  return [...firstInnings.balls, ...secondInnings.balls];
}

export { TEAMS };
