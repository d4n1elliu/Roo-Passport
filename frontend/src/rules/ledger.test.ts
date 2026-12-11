import { describe, expect, it } from 'vitest';
import { LATE_RELEASE_HOURS, balanceOf, isLateRelease, meritsFor, runningBalances } from './ledger';
import { pointsFor } from './points';

describe('meritsFor', () => {
  it('gives one entry for the shift and one for each thing the organiser ticked', () => {
    expect(meritsFor({ onTime: false, mentored: false, feedback: false })).toEqual(['completion']);
    expect(meritsFor({ onTime: true, mentored: true, feedback: true })).toEqual([
      'completion',
      'on-time',
      'mentored',
      'feedback',
    ]);
  });

  it('adds up to the points for the same shift', () => {
    const shift = { onTime: true, mentored: false, feedback: true };
    expect(balanceOf(meritsFor(shift))).toBe(pointsFor(shift));
  });
});

describe('isLateRelease', () => {
  it('is late only with less than 48 hours of notice', () => {
    expect(isLateRelease(LATE_RELEASE_HOURS)).toBe(false);
    expect(isLateRelease(LATE_RELEASE_HOURS - 1)).toBe(true);
    expect(isLateRelease(-3)).toBe(true);
  });

  it('is never late for an event with no published date', () => {
    expect(isLateRelease(null)).toBe(false);
  });
});

describe('runningBalances', () => {
  it('starts at nothing', () => {
    expect(runningBalances([])).toEqual([]);
    expect(balanceOf([])).toBe(0);
  });

  it('takes demerits off what has been earned', () => {
    expect(runningBalances(['completion', 'on-time', 'late-release', 'no-show'])).toEqual([20, 30, 25, 5]);
  });

  it('never goes below zero, and counts points earned afterwards in full', () => {
    expect(runningBalances(['no-show', 'completion', 'no-show', 'no-show', 'completion'])).toEqual([0, 20, 0, 0, 20]);
  });
});
