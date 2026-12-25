export function buildTemplateCommentary(ball) {
  const { bowler, batter, runs, extras, wicket, totals } = ball;

  if (wicket?.isWicket) {
    return `WICKET! ${bowler} dismisses ${batter} (${wicket.kind || 'out'}). Score ${totals.runs}/${totals.wickets}.`;
  }
  if (extras?.wide > 0) {
    return `Wide ball from ${bowler}, ${extras.wide} extra run. Score ${totals.runs}/${totals.wickets}.`;
  }
  if (extras?.noBall > 0) {
    return `No-ball by ${bowler}, ${runs} off the bat. Score ${totals.runs}/${totals.wickets}.`;
  }
  if (extras?.bye > 0) {
    return `${bowler} to ${batter}, ${extras.bye} bye(s). Score ${totals.runs}/${totals.wickets}.`;
  }
  if (runs === 6) {
    return `SIX! ${batter} launches ${bowler} over the ropes!`;
  }
  if (runs === 4) {
    return `FOUR! ${batter} finds the boundary off ${bowler}.`;
  }
  if (runs === 0) {
    return `Dot ball, ${bowler} keeps ${batter} quiet.`;
  }
  return `${bowler} to ${batter}, ${runs} run${runs === 1 ? '' : 's'}. Score ${totals.runs}/${totals.wickets}.`;
}

function collectAllowedNumbers(ball) {
  const nums = new Set([
    ball.innings,
    ball.over,
    ball.runs,
    ball.extras?.wide ?? 0,
    ball.extras?.noBall ?? 0,
    ball.extras?.bye ?? 0,
    ball.totals?.runs ?? 0,
    ball.totals?.wickets ?? 0,
    ball.totals?.legalBalls ?? 0,
  ]);

  if (ball.totals?.overs) {
    for (const part of String(ball.totals.overs).split('.')) {
      nums.add(Number(part));
    }
  }

  return nums;
}

export function validateCommentaryNumbers(text, ball) {
  const matches = String(text).match(/\d+/g);
  if (!matches) return true;

  const allowed = collectAllowedNumbers(ball);
  return matches.every((m) => allowed.has(Number(m)));
}

export function sanitizeCommentary(aiText, ball) {
  const trimmed = typeof aiText === 'string' ? aiText.split('\n')[0].trim() : '';
  if (!trimmed || !validateCommentaryNumbers(trimmed, ball)) {
    return buildTemplateCommentary(ball);
  }
  return trimmed;
}
