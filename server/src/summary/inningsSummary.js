import { Ball } from '../models/Ball.js';
import { InningsSummary } from '../models/InningsSummary.js';
import { generateText } from '../llm/client.js';

const SYSTEM_PROMPT =
  'You are a cricket summarizer. Given 3 factual highlight items, return a JSON array of ' +
  'exactly 3 short strings phrasing those highlights. Use ONLY the numbers provided.';

export function pickHighlightsData(balls) {
  if (!balls || balls.length === 0) return null;

  const last = balls[balls.length - 1];
  const { runs, wickets, overs } = last.totals;

  const batterRuns = new Map();
  for (const b of balls) {
    batterRuns.set(b.batter, (batterRuns.get(b.batter) || 0) + b.runs);
  }
  let topBatter = 'Unknown';
  let topRuns = 0;
  for (const [name, r] of batterRuns.entries()) {
    if (r >= topRuns) {
      topRuns = r;
      topBatter = name;
    }
  }

  const bowlerWickets = new Map();
  for (const b of balls) {
    if (b.wicket?.isWicket) {
      bowlerWickets.set(b.bowler, (bowlerWickets.get(b.bowler) || 0) + 1);
    }
  }
  let topBowler = null;
  let maxWickets = 0;
  for (const [name, w] of bowlerWickets.entries()) {
    if (w > maxWickets) {
      maxWickets = w;
      topBowler = name;
    }
  }

  const fours = balls.filter((b) => b.runs === 4).length;
  const sixes = balls.filter((b) => b.runs === 6).length;

  return {
    innings: last.innings,
    runs,
    wickets,
    overs,
    topBatter,
    topRuns,
    topBowler,
    maxWickets,
    fours,
    sixes,
  };
}

export function buildTemplateSummary(data) {
  const line1 = `Innings ${data.innings} finished at ${data.runs}/${data.wickets} in ${data.overs} overs.`;
  const line2 = `${data.topBatter} led the batting with ${data.topRuns} runs.`;
  const line3 = data.topBowler
    ? `${data.topBowler} topped the bowling with ${data.maxWickets} wicket(s).`
    : `The innings featured ${data.fours} fours and ${data.sixes} sixes.`;
  return [line1, line2, line3];
}

export function validateSummaryNumbers(lines, data) {
  if (!Array.isArray(lines) || lines.length !== 3) return false;

  const allowed = new Set([
    data.innings,
    data.runs,
    data.wickets,
    data.topRuns,
    data.maxWickets,
    data.fours,
    data.sixes,
  ]);
  for (const part of String(data.overs).split('.')) {
    allowed.add(Number(part));
  }

  return lines.every((line) => {
    if (typeof line !== 'string' || !line.trim()) return false;
    const nums = line.match(/\d+/g);
    if (!nums) return true;
    return nums.every((n) => allowed.has(Number(n)));
  });
}

export async function generateInningsSummary(matchId, cycle, innings, llm = generateText) {
  const existing = await InningsSummary.findOne({ matchId, cycle, innings }).lean();
  if (existing) return null;

  const balls = await Ball.find({ matchId, cycle, innings }).sort({ seq: 1 }).lean();
  const data = pickHighlightsData(balls);
  if (!data) return null;

  let highlights = buildTemplateSummary(data);

  try {
    const raw = await llm({
      systemPrompt: SYSTEM_PROMPT,
      userPrompt: JSON.stringify(data),
      maxTokens: 250,
      timeoutMs: 6000,
    });
    if (raw) {
      const cleaned = raw.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      if (validateSummaryNumbers(parsed, data)) {
        highlights = parsed.map((s) => s.trim());
      }
    }
  } catch {
    // Fall back to template summary.
  }

  try {
    const doc = await InningsSummary.create({ matchId, cycle, innings, highlights });
    return {
      matchId: doc.matchId,
      cycle: doc.cycle,
      innings: doc.innings,
      highlights: doc.highlights,
    };
  } catch (err) {
    if (err.code === 11000) return null;
    throw err;
  }
}
