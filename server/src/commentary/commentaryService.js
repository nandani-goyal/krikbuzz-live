import { CommentaryCache } from '../models/CommentaryCache.js';
import { generateText } from '../llm/client.js';
import {
  buildTemplateCommentary,
  validateCommentaryNumbers,
} from './templateCommentary.js';

const BATCH_SIZE = 10;
const SYSTEM_PROMPT =
  'You are a lively cricket commentator. Given a JSON array of deliveries, return a JSON array ' +
  'of the exact same length with one varied, punchy commentary line per delivery. ' +
  'Use ONLY the provided ball data and do not invent any numbers.';

let inFlight = false;
let backoffMs = 0;
let backoffUntil = 0;

export async function getCachedCommentary(matchId, scriptIndex) {
  const doc = await CommentaryCache.findOne({ matchId, scriptIndex }).lean();
  return doc ? doc.text : null;
}

export async function generateBatchCommentary(items, llm = generateText) {
  const payload = items.map(({ scriptIndex, ball }) => ({
    scriptIndex,
    innings: ball.innings,
    over: ball.over,
    batter: ball.batter,
    bowler: ball.bowler,
    runs: ball.runs,
    extras: ball.extras,
    wicket: ball.wicket,
    totals: ball.totals,
  }));

  const raw = await llm({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt: JSON.stringify(payload),
    maxTokens: 600,
    timeoutMs: 8000,
  });

  let parsed = [];
  if (raw) {
    const cleaned = raw.replace(/```json|```/g, '').trim();
    const arr = JSON.parse(cleaned);
    if (Array.isArray(arr)) {
      parsed = arr;
    }
  }

  let aiCount = 0;
  let rejectedCount = 0;

  const results = items.map((item, idx) => {
    const candidate = typeof parsed[idx] === 'string' ? parsed[idx].split('\n')[0].trim() : '';
    if (candidate && validateCommentaryNumbers(candidate, item.ball)) {
      aiCount += 1;
      return { scriptIndex: item.scriptIndex, text: candidate, isAi: true };
    }
    rejectedCount += 1;
    console.warn(
      `[Commentary] Rejected/missing AI line for scriptIndex=${item.scriptIndex}: "${candidate}"`
    );
    return {
      scriptIndex: item.scriptIndex,
      text: buildTemplateCommentary(item.ball),
      isAi: false,
    };
  });

  console.log(`[Commentary] Batch complete: ${aiCount} AI lines, ${rejectedCount} fallback.`);
  return results;
}

export function scheduleUpcomingBatch(matchId, script, startIndex) {
  if (inFlight || Date.now() < backoffUntil) {
    return;
  }

  inFlight = true;

  (async () => {
    try {
      const candidates = [];
      for (let i = 0; i < BATCH_SIZE; i += 1) {
        const idx = (startIndex + i) % script.length;
        candidates.push({ scriptIndex: idx, ball: script[idx] });
      }

      const existing = await CommentaryCache.find({
        matchId,
        scriptIndex: { $in: candidates.map((c) => c.scriptIndex) },
      })
        .select('scriptIndex')
        .lean();

      const existingSet = new Set(existing.map((e) => e.scriptIndex));
      const missing = candidates.filter((c) => !existingSet.has(c.scriptIndex));

      if (missing.length === 0) {
        backoffMs = 0;
        return;
      }

      const results = await generateBatchCommentary(missing);
      // Only cache validated AI lines so template fallbacks can be retried later.
      const aiResults = results.filter((r) => r.isAi);

      await Promise.all(
        aiResults.map((r) =>
          CommentaryCache.updateOne(
            { matchId, scriptIndex: r.scriptIndex },
            { $setOnInsert: { text: r.text } },
            { upsert: true }
          )
        )
      );

      backoffMs = 0;
    } catch (err) {
      console.error('[Commentary] Batch failed:', err.message);
      if (err?.status === 429) {
        backoffMs = backoffMs === 0 ? 10000 : Math.min(backoffMs * 2, 60000);
        backoffUntil = Date.now() + backoffMs;
      }
    } finally {
      inFlight = false;
    }
  })();
}
