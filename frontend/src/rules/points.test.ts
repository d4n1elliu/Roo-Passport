import { describe, expect, it } from 'vitest';
import { nextTierFor, pointsFor, tierFor } from './points';

describe('pointsFor', () => {
  it('gives 20 for a completed shift with nothing extra', () => {
    expect(pointsFor({ onTime: false, mentored: false, feedback: false })).toBe(20);
  });

  it('adds 10 for on time, 10 for helping a newcomer and 5 for feedback', () => {
    expect(pointsFor({ onTime: true, mentored: false, feedback: false })).toBe(30);
    expect(pointsFor({ onTime: true, mentored: true, feedback: true })).toBe(45);
  });
});

describe('tiers', () => {
  it('has no tier below 20 points and aims for Bronze', () => {
    expect(tierFor(19)).toBeNull();
    expect(nextTierFor(19)?.name).toBe('Bronze');
  });

  it('reaches a tier at exactly its threshold', () => {
    expect(tierFor(20)?.name).toBe('Bronze');
    expect(tierFor(60)?.name).toBe('Silver');
    expect(nextTierFor(60)?.name).toBe('Gold');
  });

  it('has nothing further to aim for at Gold', () => {
    expect(tierFor(110)?.name).toBe('Gold');
    expect(nextTierFor(110)).toBeNull();
  });
});
