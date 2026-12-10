import { get } from './client';
import { VolunteerMetricsSchema, type VolunteerMetrics } from './schemas/metrics';

export const MY_METRICS_PATH = '/volunteers/me/metrics';

export const getMyMetrics = (): Promise<VolunteerMetrics> => get(MY_METRICS_PATH, VolunteerMetricsSchema);
