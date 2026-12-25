import { describe, it, expect, vi } from 'vitest';
import {
  buildTemplateCommentary,
  validateCommentaryNumbers,
  sanitizeCommentary,
} from '../../../server/src/commentary/templateCommentary.js';
import { generateBatchCommentary } from '../../../server/src/commentary/commentaryService.js';

const sampleBall = {
  innings: 1,
  over: 3,
  batter: 'R. Sharma',
  nonStriker: 'I. Kishan',
  bowler: 'D. Chahar',
  runs: 4,
  extras: { wide: 0, noBall: 0, bye: 0 },
  wicket: { isWicket: false, kind: null, playerOut: null },
  totals: { runs: 24, wickets: 1, legalBalls: 15, overs: '2.3' },
};

describe('commentary number validation', () => {
  it('accepts AI commentary whose numbers match the ball data', () => {
    const line = 'FOUR! R. Sharma smashes D. Chahar for 4, moving to 24/1 in over 3.';
    expect(validateCommentaryNumbers(line, sampleBall)).toBe(true);
    expect(sanitizeCommentary(line, sampleBall)).toBe(line);
  });

  it('rejects AI commentary with a number not in the ball data and uses template', () => {
    const hallucinated = 'FOUR! R. Sharma reaches his 50 off just 20 balls!';
    expect(validateCommentaryNumbers(hallucinated, sampleBall)).toBe(false);
    expect(sanitizeCommentary(hallucinated, sampleBall)).toBe(
      buildTemplateCommentary(sampleBall)
    );
  });
});

describe('batch commentary generation with mocked LLM', () => {
  it('uses mocked LLM lines when valid and falls back to template when invalid', async () => {
    const items = [
      { scriptIndex: 0, ball: sampleBall },
      {
        scriptIndex: 1,
        ball: {
          ...sampleBall,
          runs: 0,
          wicket: { isWicket: true, kind: 'bowled', playerOut: 'R. Sharma' },
          totals: { runs: 24, wickets: 2, legalBalls: 16, overs: '2.4' },
        },
      },
    ];

    const llmMock = vi.fn(async () =>
      JSON.stringify([
        'Crisp 4 from R. Sharma!',
        'Hallucinated 999 mph yorker!',
      ])
    );

    const results = await generateBatchCommentary(items, llmMock);

    expect(llmMock).toHaveBeenCalledOnce();
    expect(results[0].text).toBe('Crisp 4 from R. Sharma!');
    expect(results[1].text).toBe(buildTemplateCommentary(items[1].ball));
  });
});
