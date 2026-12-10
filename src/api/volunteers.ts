import { get, post, put } from './client';
import { VolunteerMetricsSchema, type VolunteerMetrics } from './schemas/metrics';
import { PassportSchema, StandingsSchema } from './schemas/passport';
import { PracticeSummarySchema, ProfileSchema, type PracticeRun, type Profile } from './schemas/profile';

export const MY_METRICS_PATH = '/volunteers/me/metrics';
export const MY_PASSPORT_PATH = '/volunteers/me/passport';
export const MY_PROFILE_PATH = '/volunteers/me/profile';
export const MY_PRACTICE_RUNS_PATH = '/volunteers/me/practice-runs';
export const STANDINGS_PATH = '/volunteers/standings';

export const getMyMetrics = (): Promise<VolunteerMetrics> => get(MY_METRICS_PATH, VolunteerMetricsSchema);

export const getMyPassport = () => get(MY_PASSPORT_PATH, PassportSchema);

export const getStandings = () => get(STANDINGS_PATH, StandingsSchema);

export const saveMyProfile = (profile: Profile) => put(MY_PROFILE_PATH, profile, ProfileSchema);

export const recordPracticeRun = (run: PracticeRun) => post(MY_PRACTICE_RUNS_PATH, run, PracticeSummarySchema);
