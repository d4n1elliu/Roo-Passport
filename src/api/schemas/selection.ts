import { z } from 'zod';
import { RELIABILITY_TIERS } from '../../rules/reliability';
import { ShiftStatusSchema, LateArrivalSchema } from './participation';
import { GateSchema, POSTING_OPTIONS } from './posting';

const RosterShiftSchema = z.object({
  id: z.string(),
  volunteerName: z.string(),
  status: ShiftStatusSchema,
  offerReason: z.string(),
  late: z.boolean(),
  lateArrival: LateArrivalSchema,
});

export type RosterShift = z.infer<typeof RosterShiftSchema>;

const RosterTaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  gate: GateSchema,
  seats: z.number(),
  /** One per seat that has a volunteer. Fewer than `seats` while the task has open places. */
  shifts: z.array(RosterShiftSchema),
  /** Applicants who could be offered an open seat right now, best match first. Empty once the task is full. */
  candidates: z.array(
    z.object({
      volunteerId: z.string(),
      name: z.string(),
      total: z.number(),
      /** False when the task is not one the applicant said they would take. */
      chosen: z.boolean(),
    }),
  ),
  /** Eligible volunteers who have not applied and can be invited directly, by name. Empty once the task is full. */
  invitable: z.array(z.object({ volunteerId: z.string(), name: z.string() })),
});

export type RosterTask = z.infer<typeof RosterTaskSchema>;

/** The organiser's view of one posting: who holds each task and who could be offered the open ones. */
export const RosterSchema = z.object({
  postingId: z.string(),
  eventName: z.string(),
  date: z.iso.date().nullable(),
  applicantCount: z.number(),
  tasks: z.array(RosterTaskSchema),
  ...POSTING_OPTIONS,
});

export type Roster = z.infer<typeof RosterSchema>;

const TaskRefSchema = z.object({ id: z.string(), title: z.string() });

/** What an organiser can do about one applicant right now. */
const StandingSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('can-offer') }),
  z.object({ kind: z.literal('has-shift'), taskTitle: z.string(), status: ShiftStatusSchema }),
  z.object({ kind: z.literal('released') }),
  z.object({ kind: z.literal('no-show') }),
  z.object({ kind: z.literal('ineligible'), reason: z.string() }),
  z.object({ kind: z.literal('task-filled') }),
]);

const Ratio = z.number().min(0).max(1);

const LeaderboardRowSchema = z.object({
  rank: z.number(),
  volunteerId: z.string(),
  name: z.string(),
  daysWaiting: z.number(),
  /** True when the posting ranks this applicant ahead of the rest as a first-time volunteer. */
  prioritised: z.boolean(),
  /** The task this row is scored against. */
  scoredTask: TaskRefSchema,
  chosenTask: TaskRefSchema,
  /** Other tasks they said they would take, in the posting's order. */
  alsoTasks: z.array(TaskRefSchema),
  /** Every task at the posting they are eligible for, whether or not they chose it. */
  eligibleTasks: z.array(TaskRefSchema),
  slotLabels: z.array(z.string()),
  /** 0 to 100. */
  total: z.number(),
  /** Each criterion's own score, 0 to 1, before weighting. */
  scores: z.object({
    reliability: Ratio,
    experience: Ratio,
    fit: Ratio,
    availability: Ratio,
    briefing: Ratio,
    fairness: Ratio,
  }),
  metrics: z.object({
    events: z.number(),
    hours: z.number(),
    committed: z.number(),
    attended: z.number(),
    released: z.number(),
    noShows: z.number(),
    showUp: Ratio.nullable(),
    punctuality: Ratio.nullable(),
    /** Average first-try briefing score. null when no briefing has been played. */
    briefingAverage: z.number().nullable(),
  }),
  reliability: z.enum(RELIABILITY_TIERS),
  /** Verified shifts at any event, newest first. Empty for a newcomer. */
  history: z.array(z.object({ eventName: z.string(), taskTitle: z.string() })),
  /** Skills used on a verified shift. */
  verifiedSkills: z.array(z.string()),
  standing: StandingSchema,
});

export type LeaderboardRow = z.infer<typeof LeaderboardRowSchema>;

export const LeaderboardSchema = z.array(LeaderboardRowSchema);

export const OfferInputSchema = z.object({ taskId: z.string(), volunteerId: z.string() });

export type OfferInput = z.infer<typeof OfferInputSchema>;

export const OfferSchema = z.object({ taskTitle: z.string(), volunteerName: z.string(), score: z.number() });

export const SuggestedOffersSchema = z.object({ offers: z.array(OfferSchema) });

export const VerificationInputSchema = z.object({
  onTime: z.boolean(),
  mentored: z.boolean(),
  feedback: z.boolean(),
});

export type VerificationInput = z.infer<typeof VerificationInputSchema>;

export const VerificationSchema = z.object({ pointsAwarded: z.number() });
