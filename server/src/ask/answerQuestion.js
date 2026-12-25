const CANT_ANSWER = "I can't answer that from the match data";

function matchPlayerName(query, candidates) {
  if (!query) return null;
  const q = query.toLowerCase();
  return (
    candidates.find((name) => name.toLowerCase() === q) ||
    candidates.find((name) => name.toLowerCase().includes(q)) ||
    null
  );
}

export function answerFromBalls(classified, balls) {
  if (!balls || balls.length === 0) {
    return CANT_ANSWER;
  }

  const latest = balls[balls.length - 1];
  const currentInnings = latest.innings;
  const inningsBalls = balls.filter((b) => b.innings === currentInnings);

  switch (classified.intent) {
    case 'score': {
      const { runs, wickets, overs } = latest.totals;
      return `The score is ${runs}/${wickets} in ${overs} overs (Innings ${currentInnings}).`;
    }

    case 'run_rate': {
      const { runs, legalBalls } = latest.totals;
      const rr = legalBalls > 0 ? (runs / (legalBalls / 6)).toFixed(2) : '0.00';
      return `The current run rate is ${rr}.`;
    }

    case 'target': {
      if (currentInnings === 1) {
        return 'Innings 1 is still in progress, so no target has been set yet.';
      }
      const firstInningsBalls = balls.filter((b) => b.innings === 1);
      const firstTotal = firstInningsBalls[firstInningsBalls.length - 1]?.totals?.runs ?? 0;
      const target = firstTotal + 1;
      const needed = Math.max(0, target - latest.totals.runs);
      if (needed === 0) {
        return `The target of ${target} has been reached.`;
      }
      return `The target is ${target}; ${needed} runs needed.`;
    }

    case 'boundaries': {
      const fours = balls.filter((b) => b.runs === 4).length;
      const sixes = balls.filter((b) => b.runs === 6).length;
      return `There have been ${fours} fours and ${sixes} sixes in this match.`;
    }

    case 'last_over': {
      const targetOver = latest.over;
      const overBalls = inningsBalls.filter((b) => b.over === targetOver);
      const overRuns = overBalls.reduce(
        (sum, b) =>
          sum + b.runs + (b.extras?.wide || 0) + (b.extras?.noBall || 0) + (b.extras?.bye || 0),
        0
      );
      const overWickets = overBalls.filter((b) => b.wicket?.isWicket).length;
      return `In over ${targetOver}, ${overRuns} runs were scored and ${overWickets} wicket(s) fell.`;
    }

    case 'top_scorer': {
      const batterRuns = new Map();
      for (const b of balls) {
        batterRuns.set(b.batter, (batterRuns.get(b.batter) || 0) + b.runs);
      }
      let topName = null;
      let topRuns = -1;
      for (const [name, runs] of batterRuns.entries()) {
        if (runs > topRuns) {
          topRuns = runs;
          topName = name;
        }
      }
      return topName ? `${topName} is the top scorer with ${topRuns} runs.` : CANT_ANSWER;
    }

    case 'player_runs': {
      const batters = [...new Set(balls.map((b) => b.batter))];
      const matched = matchPlayerName(classified.player, batters);
      if (!matched) return CANT_ANSWER;

      const playerBalls = balls.filter((b) => b.batter === matched);
      const runs = playerBalls.reduce((sum, b) => sum + b.runs, 0);
      const faced = playerBalls.filter((b) => (b.extras?.wide || 0) === 0).length;
      return `${matched} has scored ${runs} runs off ${faced} balls.`;
    }

    case 'top_wicket_taker': {
      const bowlerWickets = new Map();
      for (const b of balls) {
        if (b.wicket?.isWicket) {
          bowlerWickets.set(b.bowler, (bowlerWickets.get(b.bowler) || 0) + 1);
        }
      }
      let topName = null;
      let topWickets = 0;
      for (const [name, w] of bowlerWickets.entries()) {
        if (w > topWickets) {
          topWickets = w;
          topName = name;
        }
      }
      return topName
        ? `${topName} is the top wicket taker with ${topWickets} wicket(s).`
        : 'No wickets have fallen yet.';
    }

    case 'bowler_figures': {
      const bowlers = [...new Set(balls.map((b) => b.bowler))];
      const matched = matchPlayerName(classified.player, bowlers);
      if (!matched) return CANT_ANSWER;

      const bowled = balls.filter((b) => b.bowler === matched);
      const legal = bowled.filter(
        (b) => (b.extras?.wide || 0) === 0 && (b.extras?.noBall || 0) === 0
      ).length;
      const overs = `${Math.floor(legal / 6)}.${legal % 6}`;
      const runsConceded = bowled.reduce(
        (sum, b) => sum + b.runs + (b.extras?.wide || 0) + (b.extras?.noBall || 0),
        0
      );
      const wickets = bowled.filter((b) => b.wicket?.isWicket).length;
      return `${matched} has figures of ${wickets}/${runsConceded} in ${overs} overs.`;
    }

    default:
      return CANT_ANSWER;
  }
}
