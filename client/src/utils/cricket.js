export function isLegalBall(ball) {
  const wide = ball?.extras?.wide ?? 0;
  const noBall = ball?.extras?.noBall ?? 0;
  return wide === 0 && noBall === 0;
}

export function formatOvers(legalBalls) {
  const safeBalls = Math.max(0, legalBalls);
  return `${Math.floor(safeBalls / 6)}.${safeBalls % 6}`;
}

export function computeRunRate(runs, legalBalls) {
  if (!legalBalls || legalBalls <= 0) {
    return '0.00';
  }
  return (runs / (legalBalls / 6)).toFixed(2);
}

export function mergeBall(balls, incoming) {
  if (!incoming || typeof incoming.seq !== 'number') {
    return balls;
  }

  if (balls.some((b) => b.seq === incoming.seq)) {
    return balls;
  }

  const next = [...balls, incoming];
  next.sort((a, b) => a.seq - b.seq);
  return next;
}

export function getCurrentInningsBalls(balls) {
  if (!balls || balls.length === 0) return [];
  const latest = balls[balls.length - 1];
  return balls.filter(
    (b) => b.cycle === latest.cycle && b.innings === latest.innings
  );
}

export function getCurrentOverBalls(balls) {
  if (!balls || balls.length === 0) return [];
  const latest = balls[balls.length - 1];
  return balls.filter(
    (b) =>
      b.cycle === latest.cycle &&
      b.innings === latest.innings &&
      b.over === latest.over
  );
}

export function getCurrentBatters(ball) {
  if (!ball) return { striker: '', nonStriker: '' };

  const isLegal = isLegalBall(ball);
  const overEnded = isLegal && (ball.totals?.legalBalls || 0) > 0 && ball.totals.legalBalls % 6 === 0;
  const runningRuns = (ball.runs || 0) + (ball.extras?.bye || 0);
  const crossed = !ball.wicket?.isWicket && runningRuns % 2 === 1;
  const swap = crossed !== overEnded;

  return {
    striker: swap ? ball.nonStriker : ball.batter,
    nonStriker: swap ? ball.batter : ball.nonStriker,
  };
}
