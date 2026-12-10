export interface Ranked {
  /** Match score out of 100. */
  total: number;
  daysWaiting: number;
  name: string;
}

/** Higher score first. Ties go to whoever has waited longer, then by name so the order is stable. */
export const compareRank = (a: Ranked, b: Ranked): number =>
  b.total - a.total || b.daysWaiting - a.daysWaiting || a.name.localeCompare(b.name);
