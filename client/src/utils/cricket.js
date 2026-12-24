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
