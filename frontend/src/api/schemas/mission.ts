import { z } from 'zod';

const CandidateSchema = z.object({ volunteerId: z.string(), name: z.string() });

export type Candidate = z.infer<typeof CandidateSchema>;

/** The cast and details of the scripted Shift Missions scenario. Times are 24-hour HH:mm, local to the venue. */
export const MissionSchema = z.object({
  eventName: z.string(),
  listingUrl: z.url(),
  taskTitle: z.string(),
  duties: z.array(z.string()),
  meetingPlace: z.string(),
  meetTime: z.string(),
  /** When a volunteer who cannot make the meeting time says they can arrive. */
  lateTime: z.string(),
  hours: z.number(),
  leadName: z.string(),
  /** Who holds the place when the scenario starts. */
  buddy: CandidateSchema,
  /** Who is offered the place next, in order. */
  waitlist: z.array(CandidateSchema),
});

export type Mission = z.infer<typeof MissionSchema>;

export const MissionStampInputSchema = z.object({ volunteerId: z.string(), onTime: z.boolean() });

export type MissionStampInput = z.infer<typeof MissionStampInputSchema>;

/** The volunteer's Passport totals once the stamp is counted. */
export const MissionStampResultSchema = z.object({ points: z.number(), tier: z.string().nullable() });

export type MissionStampResult = z.infer<typeof MissionStampResultSchema>;
