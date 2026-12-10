export const PATHS = {
  volunteer: '/volunteer',
  briefing: '/volunteer/briefing',
  awards: '/volunteer/awards',
  passport: '/volunteer/passport',
  organiser: '/organiser',
} as const;

export const CERTIFICATE_ROUTE = '/certificates/:code';

export const certificatePath = (code: string): string => `/certificates/${code}`;
