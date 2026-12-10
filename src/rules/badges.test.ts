import { describe, expect, it } from 'vitest';
import { earnedBadges } from './badges';

const shift = (onTime: boolean, mentored = false) => ({ onTime, mentored });

describe('earnedBadges', () => {
  it('gives nothing to a volunteer with no history', () => {
    expect(earnedBadges({ shifts: [], briefingScores: [], briefingMax: 3 })).toEqual({
      'first-shift': false,
      'on-the-dot': false,
      'newcomer-ally': false,
      'briefing-ace': false,
    });
  });

  it('gives First Shift after one verified shift, and On the Dot only after two on-time ones', () => {
    const one = earnedBadges({ shifts: [shift(true)], briefingScores: [], briefingMax: 3 });
    expect(one['first-shift']).toBe(true);
    expect(one['on-the-dot']).toBe(false);

    const two = earnedBadges({ shifts: [shift(true), shift(false), shift(true)], briefingScores: [], briefingMax: 3 });
    expect(two['on-the-dot']).toBe(true);
  });

  it('gives Newcomer Ally for helping a newcomer and Briefing Ace for a perfect first try', () => {
    const badges = earnedBadges({ shifts: [shift(false, true)], briefingScores: [2, 3], briefingMax: 3 });
    expect(badges['newcomer-ally']).toBe(true);
    expect(badges['briefing-ace']).toBe(true);
    expect(earnedBadges({ shifts: [], briefingScores: [2], briefingMax: 3 })['briefing-ace']).toBe(false);
  });
});
