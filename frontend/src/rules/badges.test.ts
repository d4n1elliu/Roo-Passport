import { describe, expect, it } from 'vitest';
import { badgeProgress } from './badges';
import { meritsFor } from './ledger';

const shift = (onTime: boolean, mentored = false, feedback = false) => meritsFor({ onTime, mentored, feedback });

describe('badgeProgress', () => {
  it('starts a volunteer with no history at nothing', () => {
    expect(badgeProgress({ ledger: [], briefings: [] })).toEqual({
      'first-shift': 0,
      'reliable-volunteer': 0,
      'newcomer-mentor': 0,
      'event-hero': 0,
      'briefing-ace': 0,
    });
  });

  it('counts on-time shifts towards Reliable Volunteer and stops at its goal of three', () => {
    const two = badgeProgress({ ledger: [...shift(true), ...shift(false), ...shift(true)], briefings: [] });
    expect(two['first-shift']).toBe(1);
    expect(two['reliable-volunteer']).toBe(2);

    const four = badgeProgress({
      ledger: [...shift(true), ...shift(true), ...shift(true), ...shift(true)],
      briefings: [],
    });
    expect(four['reliable-volunteer']).toBe(3);
  });

  it('counts helping a newcomer, positive feedback and a perfect first try at a briefing', () => {
    const progress = badgeProgress({
      ledger: [...shift(false, true, true), ...shift(false, false, true)],
      briefings: [
        { score: 2, outOf: 3 },
        { score: 3, outOf: 3 },
      ],
    });
    expect(progress['newcomer-mentor']).toBe(1);
    expect(progress['event-hero']).toBe(2);
    expect(progress['briefing-ace']).toBe(1);
    expect(badgeProgress({ ledger: ['no-show', 'late-release'], briefings: [] })['first-shift']).toBe(0);
    expect(badgeProgress({ ledger: [], briefings: [{ score: 2, outOf: 3 }] })['briefing-ace']).toBe(0);
  });
});
