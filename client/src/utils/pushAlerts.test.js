import { describe, it, expect } from 'vitest';

function deriveAlertLabel({ supported, blocked, enabled, busy }) {
  if (!supported) return 'Unsupported';
  if (busy) return '...';
  if (blocked) return 'Blocked';
  return enabled ? 'On' : 'Off';
}

describe('wicket alert bell states', () => {
  it('shows On, Off, Blocked, and loading states clearly', () => {
    expect(deriveAlertLabel({ supported: true, blocked: false, enabled: true, busy: false })).toBe('On');
    expect(deriveAlertLabel({ supported: true, blocked: false, enabled: false, busy: false })).toBe('Off');
    expect(deriveAlertLabel({ supported: true, blocked: true, enabled: false, busy: false })).toBe('Blocked');
    expect(deriveAlertLabel({ supported: true, blocked: false, enabled: false, busy: true })).toBe('...');
  });
});
