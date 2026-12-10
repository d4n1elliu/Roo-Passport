import { get } from './client';
import { VolunteerMetricsSchema, type VolunteerMetrics } from './schemas/metrics';
import { PassportSchema, StandingsSchema } from './schemas/passport';

export const MY_METRICS_PATH = '/volunteers/me/metrics';
export const MY_PASSPORT_PATH = '/volunteers/me/passport';
export const STANDINGS_PATH = '/volunteers/standings';

export const getMyMetrics = (): Promise<VolunteerMetrics> => get(MY_METRICS_PATH, VolunteerMetricsSchema);

export const getMyPassport = () => get(MY_PASSPORT_PATH, PassportSchema);

export const getStandings = () => get(STANDINGS_PATH, StandingsSchema);
