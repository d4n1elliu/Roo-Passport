import { describe, expect, it } from 'vitest';
import { decodeSnapshot, encodeSnapshot, type Snapshot } from './snapshot';

const snapshot: Snapshot = {
  v: 3,
  name: 'Zoë O’Brien',
  avatar: 'coral',
  memberNo: '0001',
  tier: 'Bronze',
  points: 30,
  hours: 4,
  issued: '10 Dec 2026',
  badges: [{ id: 'first-shift', name: 'First Shift' }],
  skills: ['Guest welcome'],
  shifts: [{ event: 'Community AI Night', date: 'Thursday 17 December 2026', role: 'Check-in buddy', points: 30 }],
};

describe('snapshot links', () => {
  it('survive a round trip, including names with accents', () => {
    expect(decodeSnapshot(encodeSnapshot(snapshot))).toEqual(snapshot);
  });

  it('use only characters that are safe in a URL path', () => {
    expect(encodeSnapshot(snapshot)).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('reject a code that is not a snapshot', () => {
    expect(decodeSnapshot('not-a-real-code')).toBeNull();
    expect(decodeSnapshot(btoa(JSON.stringify({ v: 3, name: 'Only a name' })))).toBeNull();
  });
});
