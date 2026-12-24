import { describe, it, expect } from 'vitest';
import { isLegalBall, formatOvers, computeRunRate, mergeBall } from './cricket.js';

describe('legal-ball counting and overs', () => {
  it('treats normal deliveries and byes as legal balls', () => {
    expect(isLegalBall({ extras: { wide: 0, noBall: 0, bye: 0 } })).toBe(true);
    expect(isLegalBall({ extras: { wide: 0, noBall: 0, bye: 2 } })).toBe(true);
  });

  it('treats wides and no-balls as illegal deliveries', () => {
    expect(isLegalBall({ extras: { wide: 1, noBall: 0, bye: 0 } })).toBe(false);
    expect(isLegalBall({ extras: { wide: 0, noBall: 1, bye: 0 } })).toBe(false);
  });

  it('formats overs from legal balls only', () => {
    expect(formatOvers(0)).toBe('0.0');
    expect(formatOvers(6)).toBe('1.0');
    expect(formatOvers(109)).toBe('18.1');
  });
});

describe('run rate calculation', () => {
  it('returns 0.00 when no legal balls have been bowled', () => {
    expect(computeRunRate(5, 0)).toBe('0.00');
  });

  it('computes runs per over to 2 decimal places', () => {
    expect(computeRunRate(60, 36)).toBe('10.00');
    expect(computeRunRate(45, 30)).toBe('9.00');
  });
});

describe('reconnect ordering and duplicate handling', () => {
  it('ignores duplicate seqs and keeps balls sorted by seq', () => {
    let balls = [];
    balls = mergeBall(balls, { seq: 3, runs: 1 });
    balls = mergeBall(balls, { seq: 1, runs: 4 });
    balls = mergeBall(balls, { seq: 2, runs: 0 });
    balls = mergeBall(balls, { seq: 2, runs: 6 });

    expect(balls.map((b) => b.seq)).toEqual([1, 2, 3]);
    expect(balls.find((b) => b.seq === 2).runs).toBe(0);
  });
});
