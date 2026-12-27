import { describe, it, expect, vi, beforeEach } from 'vitest';

const { sendNotificationMock, findMock, updateOneMock, deleteOneMock } = vi.hoisted(() => ({
  sendNotificationMock: vi.fn(),
  findMock: vi.fn(),
  updateOneMock: vi.fn(),
  deleteOneMock: vi.fn(),
}));

vi.mock('web-push', () => ({
  setVapidDetails: vi.fn(),
  sendNotification: sendNotificationMock,
}));

vi.mock('../src/config/env.js', () => ({
  env: {
    VAPID_PUBLIC_KEY: 'test-pub',
    VAPID_PRIVATE_KEY: 'test-priv',
    VAPID_SUBJECT: 'mailto:test@krikbuzz.local',
  },
}));

vi.mock('../src/models/PushSubscription.js', () => ({
  PushSubscription: {
    find: () => ({ lean: findMock }),
    updateOne: updateOneMock,
    deleteOne: deleteOneMock,
  },
}));

import { sendWicketPush } from '../src/push/pushService.js';

describe('sendWicketPush', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends one notification per subscriber on a wicket ball', async () => {
    findMock.mockResolvedValue([
      { _id: 's1', userId: 'u1', endpoint: 'https://push/1', keys: { p256dh: 'a', auth: 'b' }, lastSentAt: null },
      { _id: 's2', userId: 'u2', endpoint: 'https://push/2', keys: { p256dh: 'c', auth: 'd' }, lastSentAt: null },
    ]);
    sendNotificationMock.mockResolvedValue({});

    await sendWicketPush({
      bowler: 'J. Bumrah',
      batter: 'R. Gaikwad',
      wicket: { isWicket: true },
      totals: { runs: 50, wickets: 2 },
    });

    expect(sendNotificationMock).toHaveBeenCalledTimes(2);
    expect(updateOneMock).toHaveBeenCalledTimes(2);
  });

  it('sends no notifications on a normal ball', async () => {
    await sendWicketPush({
      bowler: 'J. Bumrah',
      batter: 'R. Gaikwad',
      wicket: { isWicket: false },
      totals: { runs: 51, wickets: 2 },
    });

    expect(sendNotificationMock).not.toHaveBeenCalled();
  });

  it('removes dead (410) subscriptions without throwing', async () => {
    findMock.mockResolvedValue([
      { _id: 's1', userId: 'u1', endpoint: 'https://push/1', keys: { p256dh: 'a', auth: 'b' }, lastSentAt: null },
    ]);
    sendNotificationMock.mockRejectedValue({ statusCode: 410 });

    await expect(
      sendWicketPush({
        bowler: 'J. Bumrah',
        batter: 'R. Gaikwad',
        wicket: { isWicket: true },
        totals: { runs: 50, wickets: 2 },
      })
    ).resolves.toBeUndefined();

    expect(deleteOneMock).toHaveBeenCalledWith({ _id: 's1' });
  });
});
