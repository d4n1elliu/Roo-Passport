export interface Ranked {
  /** Match score out of 100. */
  total: number;
  /** True for applicants the posting puts ahead of the rest, whatever their score. */
  prioritised: boolean;
  daysWaiting: number;
  name: string;
}

/**
 * Prioritised applicants first, then the higher score. Ties go to whoever has waited longer, then by name so the
 * order is stable.
 */
export const compareRank = (a: Ranked, b: Ranked): number =>
  Number(b.prioritised) - Number(a.prioritised) ||
  b.total - a.total ||
  b.daysWaiting - a.daysWaiting ||
  a.name.localeCompare(b.name);
