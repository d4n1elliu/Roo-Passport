/** Who a task is open to. Eligibility is a gate, not a score: it never changes a ranking, only who is in it. */
export type Gate = 'lead-experience' | 'first-timer' | 'open';

interface Access {
  gate: Gate;
  /** True when the posting is restricted to members of the MLAI community. */
  mlaiMembersOnly: boolean;
}

interface Volunteer {
  leadExperience: boolean;
  mlaiMember: boolean;
  /** Verified shifts done so far. */
  events: number;
}

/** A first-timer has no verified shift yet. */
export const isFirstTimer = (volunteer: Pick<Volunteer, 'events'>): boolean => volunteer.events === 0;

/** Returns the reason a volunteer cannot take a task, or null if they can. */
export function ineligibleReason({ gate, mlaiMembersOnly }: Access, volunteer: Volunteer): string | null {
  if (mlaiMembersOnly && !volunteer.mlaiMember) return 'MLAI community members only';
  if (gate === 'lead-experience' && !volunteer.leadExperience) return 'Needs lead experience';
  if (gate === 'first-timer' && !isFirstTimer(volunteer)) return 'Newcomer place';
  return null;
}
