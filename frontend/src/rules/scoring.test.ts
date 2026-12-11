import { describe, expect, it } from 'vitest';
import { metrics, type History } from './metrics';
import {
  CRITERION_IDS,
  DEFAULT_WEIGHTS,
  criterionScores,
  matchTotal,
  type Applicant,
  type CriterionScores,
} from './scoring';

const NO_HISTORY: History = { committed: 0, attended: 0, onTime: 0, released: 0, hours: 0, briefings: [] };

const applicant = (overrides: Partial<Applicant> = {}, history: Partial<History> = {}): Applicant => ({
  metrics: metrics({ ...NO_HISTORY, ...history }),
  preference: 'this-task',
  hasSkill: true,
  windowsCovered: 3,
  windowsTotal: 3,
  coversMainWindow: true,
  daysWaiting: 30,
  ...overrides,
});

const uniform = (value: number): CriterionScores => ({
  reliability: value,
  experience: value,
  fit: value,
  availability: value,
  briefing: value,
  fairness: value,
});

describe('criterionScores', () => {
  it('scores a newcomer with no history at the neutral defaults', () => {
    const scores = criterionScores(applicant());

    expect(scores.reliability).toBe(0.6);
    expect(scores.experience).toBe(0);
    expect(scores.briefing).toBe(0.5);
  });

  it('gives full reliability to a perfect record', () => {
    const scores = criterionScores(applicant({}, { committed: 5, attended: 5, onTime: 5 }));

    expect(scores.reliability).toBe(1);
  });

  it('blends show-up rate, punctuality and released spots into reliability', () => {
    const scores = criterionScores(applicant({}, { committed: 4, attended: 3, onTime: 3, released: 1 }));

    expect(scores.reliability).toBeCloseTo(0.65 * 0.75 + 0.25 * 1 + 0.1 * 0.75);
  });

  it('caps experience at five events', () => {
    expect(criterionScores(applicant({}, { committed: 2, attended: 2 })).experience).toBe(0.4);
    expect(criterionScores(applicant({}, { committed: 8, attended: 8 })).experience).toBe(1);
  });

  it('rewards choosing the task more than already having its skill', () => {
    expect(criterionScores(applicant({ preference: 'this-task', hasSkill: true })).fit).toBe(1);
    expect(criterionScores(applicant({ preference: 'this-task', hasSkill: false })).fit).toBe(0.6);
    expect(criterionScores(applicant({ preference: 'same-group', hasSkill: false })).fit).toBe(0.3);
    expect(criterionScores(applicant({ preference: 'other', hasSkill: true })).fit).toBe(0.4);
    expect(criterionScores(applicant({ preference: 'other', hasSkill: false })).fit).toBe(0);
  });

  it('halves availability when the main window is not covered', () => {
    const withMain = applicant({ windowsCovered: 2, coversMainWindow: true });
    const withoutMain = applicant({ windowsCovered: 2, coversMainWindow: false });

    expect(criterionScores(withMain).availability).toBeCloseTo(2 / 3);
    expect(criterionScores(withoutMain).availability).toBeCloseTo(1 / 3);
  });

  it('scores no availability as zero', () => {
    expect(criterionScores(applicant({ windowsCovered: 0, coversMainWindow: false })).availability).toBe(0);
  });

  it('uses the average share of quiz questions right first try', () => {
    const perfect = { score: 3, outOf: 3 };

    expect(criterionScores(applicant({}, { briefings: [perfect, perfect] })).briefing).toBe(1);
    expect(criterionScores(applicant({}, { briefings: [perfect, { score: 0, outOf: 5 }] })).briefing).toBe(0.5);
  });

  it('caps fair access at thirty days of waiting', () => {
    expect(criterionScores(applicant({ daysWaiting: 15 })).fairness).toBe(0.5);
    expect(criterionScores(applicant({ daysWaiting: 45 })).fairness).toBe(1);
  });

  it('keeps every score between 0 and 1', () => {
    const scores = criterionScores(
      applicant({ windowsCovered: 9, daysWaiting: 400 }, { briefings: [{ score: 9, outOf: 3 }] }),
    );

    for (const id of CRITERION_IDS) {
      expect(scores[id]).toBeGreaterThanOrEqual(0);
      expect(scores[id]).toBeLessThanOrEqual(1);
    }
  });
});

describe('matchTotal', () => {
  it('uses default weights that add up to 100', () => {
    expect(CRITERION_IDS.reduce((sum, id) => sum + DEFAULT_WEIGHTS[id], 0)).toBe(100);
  });

  it('gives 100 for a perfect applicant and 0 for the opposite', () => {
    expect(matchTotal(uniform(1), DEFAULT_WEIGHTS)).toBe(100);
    expect(matchTotal(uniform(0), DEFAULT_WEIGHTS)).toBe(0);
  });

  it('weights each criterion by its share of the total', () => {
    const scores = { ...uniform(1), reliability: 0.6, experience: 0 };

    expect(matchTotal(scores, DEFAULT_WEIGHTS)).toBe(68);
  });

  it('stays out of 100 when the weights do not add up to 100', () => {
    const doubled = { ...DEFAULT_WEIGHTS, reliability: 50, experience: 50 };

    expect(matchTotal(uniform(1), doubled)).toBe(100);
    expect(matchTotal(uniform(0.5), doubled)).toBe(50);
  });

  it('gives 0 when every weight is zero, with nothing to divide by', () => {
    const none = { reliability: 0, experience: 0, fit: 0, availability: 0, briefing: 0, fairness: 0 };

    expect(matchTotal(uniform(1), none)).toBe(0);
  });
});
