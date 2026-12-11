export const RELIABILITY_TIERS = ['new', 'building', 'consistent'] as const;

export type ReliabilityTier = (typeof RELIABILITY_TIERS)[number];

const CONSISTENT_MIN_OUTCOMES = 3;
/** On time for at least two of every three recorded outcomes. */
const CONSISTENT_ON_TIME = { numerator: 2, denominator: 3 } as const;

interface Attendance {
  attended: number;
  onTime: number;
  noShows: number;
}

/**
 * How dependable a volunteer's record is. Only shifts where attendance was recorded count: those attended and
 * confirmed no-shows. Released spots and unanswered offers are left out, so handing a place back early costs nothing.
 */
export function reliabilityTier({ attended, onTime, noShows }: Attendance): ReliabilityTier {
  const outcomes = attended + noShows;
  if (outcomes === 0) return 'new';
  const mostlyOnTime = onTime * CONSISTENT_ON_TIME.denominator >= outcomes * CONSISTENT_ON_TIME.numerator;
  return outcomes >= CONSISTENT_MIN_OUTCOMES && mostlyOnTime ? 'consistent' : 'building';
}
