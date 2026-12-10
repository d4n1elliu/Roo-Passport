import { describe, expect, it } from 'vitest';
import { ineligibleReason } from './eligibility';

const NEWCOMER = { leadExperience: false, events: 0 };
const EXPERIENCED_LEAD = { leadExperience: true, events: 5 };

describe('ineligibleReason', () => {
  it('lets anyone take an open role', () => {
    expect(ineligibleReason('open', NEWCOMER)).toBeNull();
    expect(ineligibleReason('open', EXPERIENCED_LEAD)).toBeNull();
  });

  it('keeps lead roles for volunteers with lead experience', () => {
    expect(ineligibleReason('lead-experience', NEWCOMER)).toBe('Needs lead experience');
    expect(ineligibleReason('lead-experience', EXPERIENCED_LEAD)).toBeNull();
  });

  it('keeps first-timer roles for volunteers with no verified shifts', () => {
    expect(ineligibleReason('first-timer', NEWCOMER)).toBeNull();
    expect(ineligibleReason('first-timer', { leadExperience: false, events: 1 })).toBe('Newcomer place');
  });
});
