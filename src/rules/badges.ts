import type { LedgerKind } from './ledger';

export const BADGE_IDS = [
  'first-shift',
  'reliable-volunteer',
  'newcomer-mentor',
  'event-hero',
  'briefing-ace',
] as const;
export type BadgeId = (typeof BADGE_IDS)[number];

/** How many times the thing a badge rewards has to happen before it is earned. */
export const BADGE_GOALS: Record<BadgeId, number> = {
  'first-shift': 1,
  'reliable-volunteer': 3,
  'newcomer-mentor': 1,
  'event-hero': 2,
  'briefing-ace': 1,
};

interface BadgeHistory {
  /** The volunteer's ledger entries. Only merits count towards a badge. */
  ledger: LedgerKind[];
  /** One entry per briefing played: scenarios right on the first try, and how many there were. */
  briefings: { score: number; outOf: number }[];
}

/**
 * How far a volunteer is towards each badge, counted from ledger merits and briefing results only. The count
 * stops at the goal, so a badge is earned exactly when the two are equal.
 */
export function badgeProgress({ ledger, briefings }: BadgeHistory): Record<BadgeId, number> {
  const count = (kind: LedgerKind) => ledger.filter((entry) => entry === kind).length;
  const tally: Record<BadgeId, number> = {
    'first-shift': count('completion'),
    'reliable-volunteer': count('on-time'),
    'newcomer-mentor': count('mentored'),
    'event-hero': count('feedback'),
    'briefing-ace': briefings.filter(({ score, outOf }) => score === outOf).length,
  };
  for (const id of BADGE_IDS) tally[id] = Math.min(tally[id], BADGE_GOALS[id]);
  return tally;
}
