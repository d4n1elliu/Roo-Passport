import { z } from 'zod';

export const VolunteerMetricsSchema = z.object({
  events: z.number(),
  /** Share of commitments attended, 0 to 1. null when there is no history to divide by. */
  showUp: z.number().nullable(),
  punctuality: z.number().nullable(),
});

export type VolunteerMetrics = z.infer<typeof VolunteerMetricsSchema>;
