/** Who a role is open to. Eligibility is a gate, not a score: it never changes a ranking, only who is in it. */
export type Gate = 'lead-experience' | 'first-timer' | 'open';

interface Volunteer {
  leadExperience: boolean;
  /** Verified shifts done so far. */
  events: number;
}

/** Returns the reason a volunteer cannot take a role, or null if they can. */
export function ineligibleReason(gate: Gate, volunteer: Volunteer): string | null {
  if (gate === 'lead-experience' && !volunteer.leadExperience) return 'Needs lead experience';
  if (gate === 'first-timer' && volunteer.events > 0) return 'Newcomer place';
  return null;
}
