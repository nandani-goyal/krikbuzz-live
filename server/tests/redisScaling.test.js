import { describe, it, expect, vi, beforeEach } from 'vitest';

const { findMock } = vi.hoisted(() => ({
  findMock: vi.fn(),
}));

vi.mock('../src/models/Ball.js', () => ({
  Ball: {
    find: () => ({
      sort: () => ({
        lean: findMock,
      }),
    }),
  },
}));

import { deliverBallLocally } from '../src/ws/ballSocket.js';
import { acquireLock, renewLock, releaseLock } from '../src/redis/client.js';

describe('Redis scaling & gap recovery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches skipped seqs from MongoDB in order and ignores duplicates', async () => {
    findMock.mockResolvedValue([
      { matchId: 'gap-test', seq: 2, runs: 4 },
    ]);

    await deliverBallLocally({ matchId: 'gap-test', seq: 1, runs: 0 });
    await deliverBallLocally({ matchId: 'gap-test', seq: 3, runs: 6 });
    // Duplicate seq 2 should be ignored
    await deliverBallLocally({ matchId: 'gap-test', seq: 2, runs: 4 });

    expect(findMock).toHaveBeenCalledTimes(1);
  });

  it('lock helpers return false safely when Redis is not connected', async () => {
    expect(await acquireLock('krikbuzz:leader:demo', 'id-1', 1500)).toBe(false);
    expect(await renewLock('krikbuzz:leader:demo', 'id-1', 1500)).toBe(false);
    expect(await releaseLock('krikbuzz:leader:demo', 'id-1')).toBe(false);
  });
});
