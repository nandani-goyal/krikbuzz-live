import { generateText } from '../llm/client.js';

const SYSTEM_PROMPT =
  'You are a live cricket commentator. Write exactly one short, punchy commentary line ' +
  'for the delivery using ONLY the provided ball data. Do not invent any numbers or stats.';

export async function generateCommentaryLine(ball, llm = generateText) {
  const userPrompt = JSON.stringify({
    innings: ball.innings,
    over: ball.over,
    batter: ball.batter,
    bowler: ball.bowler,
    runs: ball.runs,
    extras: ball.extras,
    wicket: ball.wicket,
    totals: ball.totals,
  });

  const text = await llm({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    maxTokens: 60,
    timeoutMs: 5000,
  });

  return text ? text.split('\n')[0].trim() : null;
}
