import { describe, expect, it } from 'vitest';
import { reliabilityTier } from './reliability';

describe('reliability tier', () => {
  it('is new until attendance has been recorded once', () => {
    expect(reliabilityTier({ attended: 0, onTime: 0, noShows: 0 })).toBe('new');
  });

  it('is building until there are three recorded outcomes', () => {
    expect(reliabilityTier({ attended: 2, onTime: 2, noShows: 0 })).toBe('building');
  });

  it('is consistent with three outcomes and two in three on time', () => {
    expect(reliabilityTier({ attended: 3, onTime: 2, noShows: 0 })).toBe('consistent');
    expect(reliabilityTier({ attended: 6, onTime: 4, noShows: 0 })).toBe('consistent');
  });

  it('counts a no-show as an outcome that was not on time', () => {
    expect(reliabilityTier({ attended: 2, onTime: 2, noShows: 1 })).toBe('consistent');
    expect(reliabilityTier({ attended: 2, onTime: 2, noShows: 2 })).toBe('building');
    expect(reliabilityTier({ attended: 0, onTime: 0, noShows: 1 })).toBe('building');
  });
});
