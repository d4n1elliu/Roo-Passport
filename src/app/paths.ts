import type { Role } from '../api/schemas/session';

export const PATHS = {
  signIn: '/sign-in',
  notAuthorised: '/not-authorised',
  volunteer: '/volunteer',
  briefing: '/volunteer/briefing',
  missions: '/volunteer/missions',
  awards: '/volunteer/awards',
  passport: '/volunteer/passport',
  organiser: '/organiser',
  hiring: '/organiser/hiring',
} as const;

/** Where each role lands after signing in. */
export const HOME: Record<Role, string> = { volunteer: PATHS.volunteer, organiser: PATHS.organiser };

export const CERTIFICATE_ROUTE = '/certificates/:code';

export const certificatePath = (code: string): string => `/certificates/${code}`;
