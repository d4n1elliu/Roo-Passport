import type { CriterionId } from '../../rules/scoring';

/** How each selection criterion is named and explained to an organiser. */
export const CRITERIA_TEXT: Record<CriterionId, { label: string; help: string }> = {
  reliability: {
    label: 'Reliability',
    help: 'Show-up rate, punctuality and how rarely they release a spot. No history scores 60.',
  },
  experience: { label: 'Experience', help: 'Verified events done, capped at five.' },
  fit: { label: 'Role fit', help: 'They chose this task (or one in the same group) and have its skill.' },
  availability: {
    label: 'Availability',
    help: 'Share of the time windows covered, halved if the main event is missing.',
  },
  briefing: {
    label: 'Briefing readiness',
    help: 'Average share of briefing quiz questions right first try. No quizzes scores 50.',
  },
  fairness: { label: 'Fair access', help: 'Days waiting for a shift, capped at 30.' },
};
