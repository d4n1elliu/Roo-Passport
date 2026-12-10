import type { Metrics } from './metrics';

export const CRITERION_IDS = ['reliability', 'experience', 'fit', 'availability', 'briefing', 'fairness'] as const;
export type CriterionId = (typeof CRITERION_IDS)[number];

export type Weights = Record<CriterionId, number>;
export type CriterionScores = Record<CriterionId, number>;

export const DEFAULT_WEIGHTS: Weights = {
  reliability: 30,
  experience: 20,
  fit: 20,
  availability: 15,
  briefing: 5,
  fairness: 10,
};

/** Showing up matters most, then punctuality, then how rarely a spot is handed back. The three sum to 1. */
const RELIABILITY_SHARE = { showUp: 0.65, punctuality: 0.25, keptSpot: 0.1 };
/** A newcomer is scored just above the midpoint, so no history is neither a penalty nor a free pass. */
const RELIABILITY_WITHOUT_HISTORY = 0.6;

const EVENTS_FOR_FULL_EXPERIENCE = 5;

/** Asking for the task counts for more than already having its skill, so newcomers can still fit well. */
const FIT_SHARE = { choseTask: 0.6, choseSameGroup: 0.3, hasSkill: 0.4 };

/** Someone who cannot cover the main event is half as useful, however many other windows they offer. */
const WITHOUT_MAIN_WINDOW_FACTOR = 0.5;

const BRIEFING_QUESTIONS = 3;
const BRIEFING_WITHOUT_HISTORY = 0.5;

const DAYS_WAITING_FOR_FULL_FAIRNESS = 30;

/** How the task being scored relates to the one the applicant asked for. */
export type Preference = 'this-task' | 'same-group' | 'other';

export interface Applicant {
  metrics: Metrics;
  preference: Preference;
  hasSkill: boolean;
  windowsCovered: number;
  windowsTotal: number;
  coversMainWindow: boolean;
  daysWaiting: number;
}

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

function reliability(m: Metrics): number {
  if (m.committed === 0) return RELIABILITY_WITHOUT_HISTORY;
  return (
    RELIABILITY_SHARE.showUp * (m.showUp ?? 0) +
    RELIABILITY_SHARE.punctuality * (m.punctuality ?? 0) +
    RELIABILITY_SHARE.keptSpot * (1 - m.released / m.committed)
  );
}

function fit(preference: Preference, hasSkill: boolean): number {
  const chose =
    preference === 'this-task' ? FIT_SHARE.choseTask : preference === 'same-group' ? FIT_SHARE.choseSameGroup : 0;
  return chose + (hasSkill ? FIT_SHARE.hasSkill : 0);
}

/** Each criterion scored 0–1 for one applicant and one task. */
export function criterionScores(applicant: Applicant): CriterionScores {
  const { metrics: m, windowsCovered, windowsTotal, coversMainWindow } = applicant;
  const availability = (windowsCovered / windowsTotal) * (coversMainWindow ? 1 : WITHOUT_MAIN_WINDOW_FACTOR);

  return {
    reliability: clamp01(reliability(m)),
    experience: clamp01(m.events / EVENTS_FOR_FULL_EXPERIENCE),
    fit: clamp01(fit(applicant.preference, applicant.hasSkill)),
    availability: clamp01(availability),
    briefing: m.gameAvg === null ? BRIEFING_WITHOUT_HISTORY : clamp01(m.gameAvg / BRIEFING_QUESTIONS),
    fairness: clamp01(applicant.daysWaiting / DAYS_WAITING_FOR_FULL_FAIRNESS),
  };
}

/**
 * The weighted average of the criterion scores as a whole number out of 100. Dividing by the sum of the
 * weights keeps the result out of 100 whatever the weights add up to.
 */
export function matchTotal(scores: CriterionScores, weights: Weights): number {
  let weighted = 0;
  let total = 0;
  for (const id of CRITERION_IDS) {
    weighted += scores[id] * weights[id];
    total += weights[id];
  }
  return total > 0 ? Math.round((weighted / total) * 100) : 0;
}
