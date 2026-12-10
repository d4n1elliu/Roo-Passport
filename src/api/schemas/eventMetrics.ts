import { z } from 'zod';
import { ShiftStatusSchema } from './participation';

const VolunteerActivitySchema = z.object({
  volunteerId: z.string(),
  name: z.string(),
  taskTitle: z.string(),
  status: ShiftStatusSchema,
  /** True while the volunteer has flagged that they are running late. */
  late: z.boolean(),
  /** Quiz questions right on the first try. null when the task has no quiz or it is not done yet. */
  briefing: z.object({ score: z.number(), outOf: z.number() }).nullable(),
  /** What the organiser recorded when verifying the shift. null until then. */
  verified: z
    .object({
      hours: z.number(),
      points: z.number(),
      onTime: z.boolean(),
      mentored: z.boolean(),
      feedback: z.boolean(),
    })
    .nullable(),
});

export type VolunteerActivity = z.infer<typeof VolunteerActivitySchema>;

/** What happened at one posting: the totals, and what each volunteer with a shift did. */
export const EventMetricsSchema = z.object({
  applicants: z.number(),
  seats: z.number(),
  seatsFilled: z.number(),
  /** Shifts whose briefing is done, including those checked in or verified since. */
  confirmed: z.number(),
  /** Shifts checked in, including those verified since. */
  checkedIn: z.number(),
  verified: z.number(),
  /** Hours and points from verified shifts only. */
  hours: z.number(),
  points: z.number(),
  /** One entry per filled seat, in task order. */
  volunteers: z.array(VolunteerActivitySchema),
  /** Names of volunteers who released their spot. */
  released: z.array(z.string()),
  /** Names of volunteers an organiser recorded as missing a confirmed shift. */
  noShows: z.array(z.string()),
});

export type EventMetrics = z.infer<typeof EventMetricsSchema>;
