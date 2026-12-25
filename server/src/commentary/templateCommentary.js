function pickVariant(variants, ball) {
  const seed = (ball.over || 0) + (ball.totals?.legalBalls || 0) + (ball.runs || 0);
  return variants[seed % variants.length];
}

export function buildTemplateCommentary(ball) {
  const { bowler, batter, runs, extras, wicket, totals } = ball;

  if (wicket?.isWicket) {
    return pickVariant(
      [
        `WICKET! ${bowler} dismisses ${batter} (${wicket.kind || 'out'}). Score ${totals.runs}/${totals.wickets}.`,
        `OUT! ${batter} has to walk back (${wicket.kind || 'out'}), ${bowler} strikes! ${totals.runs}/${totals.wickets}.`,
        `Breakthrough for ${bowler}! ${batter} is gone (${wicket.kind || 'out'}).`,
      ],
      ball
    );
  }
  if (extras?.wide > 0) {
    return pickVariant(
      [
        `Wide ball from ${bowler}, ${extras.wide} extra run. Score ${totals.runs}/${totals.wickets}.`,
        `Straying down the leg side, wide called against ${bowler}. ${totals.runs}/${totals.wickets}.`,
      ],
      ball
    );
  }
  if (extras?.noBall > 0) {
    return pickVariant(
      [
        `No-ball by ${bowler}, ${runs} off the bat. Score ${totals.runs}/${totals.wickets}.`,
        `Overstepped! ${bowler} bowls a no-ball, ${batter} takes ${runs}.`,
      ],
      ball
    );
  }
  if (extras?.bye > 0) {
    return pickVariant(
      [
        `${bowler} to ${batter}, ${extras.bye} bye(s). Score ${totals.runs}/${totals.wickets}.`,
        `Beaten! ${batter} misses and they sneak ${extras.bye} bye(s).`,
      ],
      ball
    );
  }
  if (runs === 6) {
    return pickVariant(
      [
        `SIX! ${batter} launches ${bowler} over the ropes!`,
        `MAXIMUM! ${batter} sends ${bowler} sailing into the stands!`,
        `Huge hit! ${batter} clears the boundary off ${bowler} for 6.`,
      ],
      ball
    );
  }
  if (runs === 4) {
    return pickVariant(
      [
        `FOUR! ${batter} finds the boundary off ${bowler}.`,
        `Cracking shot! ${batter} threads the gap for 4 against ${bowler}.`,
        `Classy timing from ${batter}, races away for FOUR off ${bowler}.`,
      ],
      ball
    );
  }
  if (runs === 0) {
    return pickVariant(
      [
        `Dot ball, ${bowler} keeps ${batter} quiet.`,
        `Tight line from ${bowler}, ${batter} defends solidly for no run.`,
        `No run! ${bowler} beats ${batter} outside off.`,
      ],
      ball
    );
  }
  return pickVariant(
    [
      `${bowler} to ${batter}, ${runs} run${runs === 1 ? '' : 's'}. Score ${totals.runs}/${totals.wickets}.`,
      `${batter} works ${bowler} away for ${runs}. Total moves to ${totals.runs}/${totals.wickets}.`,
    ],
    ball
  );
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
