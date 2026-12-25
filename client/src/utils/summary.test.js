import { describe, it, expect } from 'vitest';
import {
  pickHighlightsData,
  buildTemplateSummary,
  validateSummaryNumbers,
} from '../../../server/src/summary/inningsSummary.js';

const sampleBalls = [
  {
    innings: 1,
    over: 1,
    batter: 'R. Sharma',
    bowler: 'D. Chahar',
    runs: 4,
    wicket: { isWicket: false },
    totals: { runs: 4, wickets: 0, overs: '0.1' },
  },
  {
    innings: 1,
    over: 1,
    batter: 'R. Sharma',
    bowler: 'D. Chahar',
    runs: 6,
    wicket: { isWicket: false },
    totals: { runs: 10, wickets: 0, overs: '0.2' },
  },
  {
    innings: 1,
    over: 1,
    batter: 'R. Sharma',
    bowler: 'D. Chahar',
    runs: 0,
    wicket: { isWicket: true },
    totals: { runs: 10, wickets: 1, overs: '0.3' },
  },
];

describe('innings summary highlights and number validation', () => {
  it('picks 3 factual highlights from stored balls', () => {
    const data = pickHighlightsData(sampleBalls);
    expect(data.runs).toBe(10);
    expect(data.wickets).toBe(1);
    expect(data.topBatter).toBe('R. Sharma');
    expect(data.topRuns).toBe(10);
    expect(data.topBowler).toBe('D. Chahar');
    expect(data.maxWickets).toBe(1);

    const template = buildTemplateSummary(data);
    expect(template).toHaveLength(3);
  });

  it('accepts valid 3-line summary and rejects hallucinated numbers', () => {
    const data = pickHighlightsData(sampleBalls);
    const valid = [
      'Innings 1 ended at 10/1 in 0.3 overs.',
      'R. Sharma scored 10 runs.',
      'D. Chahar took 1 wicket.',
    ];
    expect(validateSummaryNumbers(valid, data)).toBe(true);

    const hallucinated = [
      'Innings 1 ended at 10/1 in 0.3 overs.',
      'R. Sharma scored 99 runs.',
      'D. Chahar took 1 wicket.',
    ];
    expect(validateSummaryNumbers(hallucinated, data)).toBe(false);
  });
});
