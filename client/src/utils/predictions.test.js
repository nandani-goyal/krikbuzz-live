import { describe, it, expect } from 'vitest';
import { getBucket, scoreBucket } from '../../../server/src/scoring/scorePredictions.js';
import { getClientOpenOver } from '../hooks/usePredictions.js';

describe('prediction scoring', () => {
  it('maps total over runs (including extras) to the right bucket', () => {
    expect(getBucket(0)).toBe('0-5');
    expect(getBucket(5)).toBe('0-5');
    expect(getBucket(6)).toBe('6-10');
    expect(getBucket(10)).toBe('6-10');
    expect(getBucket(11)).toBe('11+');
    expect(getBucket(24)).toBe('11+');
  });

  it('awards 10 for exact match, 3 for neighbouring bucket, and 0 otherwise', () => {
    expect(scoreBucket('0-5', '0-5')).toBe(10);
    expect(scoreBucket('6-10', '6-10')).toBe(10);
    expect(scoreBucket('11+', '11+')).toBe(10);

    expect(scoreBucket('0-5', '6-10')).toBe(3);
    expect(scoreBucket('6-10', '0-5')).toBe(3);
    expect(scoreBucket('6-10', '11+')).toBe(3);
    expect(scoreBucket('11+', '6-10')).toBe(3);

    expect(scoreBucket('0-5', '11+')).toBe(0);
    expect(scoreBucket('11+', '0-5')).toBe(0);
  });
});

describe('over locking state', () => {
  it('opens over 1 of innings 1 before any ball is bowled', () => {
    expect(getClientOpenOver(null)).toEqual({ innings: 1, over: 1 });
  });

  it('locks over 1 as soon as its first ball is bowled and opens over 2', () => {
    expect(getClientOpenOver({ innings: 1, over: 1 })).toEqual({ innings: 1, over: 2 });
  });

  it('opens innings 2 over 1 at the innings break', () => {
    expect(getClientOpenOver({ innings: 1, over: 20 })).toEqual({ innings: 2, over: 1 });
  });
});
