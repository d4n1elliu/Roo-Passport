export const BADGE_IDS = ['first-shift', 'on-the-dot', 'newcomer-ally', 'briefing-ace'] as const;
export type BadgeId = (typeof BADGE_IDS)[number];

const ON_TIME_SHIFTS_FOR_ON_THE_DOT = 2;

interface BadgeHistory {
  /** One entry per verified shift. */
  shifts: { onTime: boolean; mentored: boolean }[];
  /** First-try briefing scores, one per briefing played. */
  briefingScores: number[];
  /** The best possible briefing score. */
  briefingMax: number;
}

/** Which badges a volunteer holds. Badges come only from verified shifts and briefing results. */
export function earnedBadges({ shifts, briefingScores, briefingMax }: BadgeHistory): Record<BadgeId, boolean> {
  return {
    'first-shift': shifts.length >= 1,
    'on-the-dot': shifts.filter((shift) => shift.onTime).length >= ON_TIME_SHIFTS_FOR_ON_THE_DOT,
    'newcomer-ally': shifts.some((shift) => shift.mentored),
    'briefing-ace': briefingScores.some((score) => score === briefingMax),
  };
}
