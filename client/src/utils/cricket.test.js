import { describe, it, expect } from 'vitest';
import {
  isLegalBall,
  formatOvers,
  computeRunRate,
  mergeBall,
  getCurrentBatters,
  getCurrentInningsBalls,
  getCurrentOverBalls,
} from './cricket.js';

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

describe('cycle isolation for header stats and current over', () => {
  it('filters out balls from earlier cycles', () => {
    const twoCycles = [
      { seq: 1, cycle: 1, innings: 1, over: 1, batter: 'R. Sharma', runs: 4 },
      { seq: 2, cycle: 1, innings: 2, over: 1, batter: 'R. Gaikwad', runs: 6 },
      { seq: 3, cycle: 2, innings: 1, over: 1, batter: 'R. Sharma', runs: 1 },
    ];

    const inningsBalls = getCurrentInningsBalls(twoCycles);
    expect(inningsBalls.map((b) => b.seq)).toEqual([3]);

    const overBalls = getCurrentOverBalls(twoCycles);
    expect(overBalls.map((b) => b.seq)).toEqual([3]);
  });
});

describe('end-of-over strike rotation', () => {
  it('swaps strike after a dot on the last ball of an over', () => {
    const dotLastBall = {
      batter: 'R. Sharma',
      nonStriker: 'I. Kishan',
      runs: 0,
      extras: { wide: 0, noBall: 0, bye: 0 },
      wicket: { isWicket: false },
      totals: { legalBalls: 6 },
    };
    expect(getCurrentBatters(dotLastBall)).toEqual({
      striker: 'I. Kishan',
      nonStriker: 'R. Sharma',
    });
  });

  it('keeps strike with the batter after a single on the last ball of an over', () => {
    const singleLastBall = {
      batter: 'R. Sharma',
      nonStriker: 'I. Kishan',
      runs: 1,
      extras: { wide: 0, noBall: 0, bye: 0 },
      wicket: { isWicket: false },
      totals: { legalBalls: 6 },
    };
    expect(getCurrentBatters(singleLastBall)).toEqual({
      striker: 'R. Sharma',
      nonStriker: 'I. Kishan',
    });
  });
});
