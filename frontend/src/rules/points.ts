/** What a verified shift is worth. Points only ever come from a shift an organiser has verified. */
export const POINTS = { completion: 20, onTime: 10, mentored: 10, feedback: 5 } as const;

export interface Recognition {
  onTime: boolean;
  mentored: boolean;
  feedback: boolean;
}

export const pointsFor = ({ onTime, mentored, feedback }: Recognition): number =>
  POINTS.completion +
  (onTime ? POINTS.onTime : 0) +
  (mentored ? POINTS.mentored : 0) +
  (feedback ? POINTS.feedback : 0);

/** Lowest first. A tier is reached once a volunteer's points are at or above `at`. */
export const TIERS = [
  { name: 'Bronze', at: 20 },
  { name: 'Silver', at: 60 },
  { name: 'Gold', at: 110 },
] as const;

type Tier = (typeof TIERS)[number];

/** The highest tier reached, or null below the first one. */
export const tierFor = (points: number): Tier | null => TIERS.findLast((tier) => points >= tier.at) ?? null;

/** The next tier to aim for, or null at the top. */
export const nextTierFor = (points: number): Tier | null => TIERS.find((tier) => points < tier.at) ?? null;
