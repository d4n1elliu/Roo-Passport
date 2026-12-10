import { describe, expect, it } from 'vitest';
import { ineligibleReason, type Gate } from './eligibility';

const NEWCOMER = { leadExperience: false, mlaiMember: true, events: 0 };
const EXPERIENCED_LEAD = { leadExperience: true, mlaiMember: true, events: 5 };

const open = (gate: Gate) => ({ gate, mlaiMembersOnly: false });

describe('ineligibleReason', () => {
  it('lets anyone take an open task', () => {
    expect(ineligibleReason(open('open'), NEWCOMER)).toBeNull();
    expect(ineligibleReason(open('open'), EXPERIENCED_LEAD)).toBeNull();
  });

  it('keeps lead tasks for volunteers with lead experience', () => {
    expect(ineligibleReason(open('lead-experience'), NEWCOMER)).toBe('Needs lead experience');
    expect(ineligibleReason(open('lead-experience'), EXPERIENCED_LEAD)).toBeNull();
  });

  it('keeps first-timer tasks for volunteers with no verified shifts', () => {
    expect(ineligibleReason(open('first-timer'), NEWCOMER)).toBeNull();
    expect(ineligibleReason(open('first-timer'), { ...NEWCOMER, events: 1 })).toBe('Newcomer place');
  });

  it('keeps a members-only posting for MLAI community members', () => {
    const membersOnly = { gate: 'open', mlaiMembersOnly: true } as const;

    expect(ineligibleReason(membersOnly, NEWCOMER)).toBeNull();
    expect(ineligibleReason(membersOnly, { ...NEWCOMER, mlaiMember: false })).toBe('MLAI community members only');
  });

  it('does not ask for membership unless the posting is restricted', () => {
    expect(ineligibleReason(open('open'), { ...NEWCOMER, mlaiMember: false })).toBeNull();
  });
});
