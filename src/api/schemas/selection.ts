import { z } from 'zod';
import { ShiftStatusSchema } from './participation';

export const MAX_WEIGHT = 50;

const WeightSchema = z.number().int().min(0).max(MAX_WEIGHT);

/** How much each selection criterion counts. Scores are normalised by the total, so it need not be 100. */
export const WeightsSchema = z.object({
  reliability: WeightSchema,
  experience: WeightSchema,
  fit: WeightSchema,
  availability: WeightSchema,
  briefing: WeightSchema,
  fairness: WeightSchema,
});

export type Weights = z.infer<typeof WeightsSchema>;

const RosterShiftSchema = z.object({
  id: z.string(),
  volunteerName: z.string(),
  status: ShiftStatusSchema,
  offerReason: z.string(),
  late: z.boolean(),
});

export type RosterShift = z.infer<typeof RosterShiftSchema>;

const RosterRoleSchema = z.object({
  id: z.string(),
  title: z.string(),
  requirement: z.string(),
  /** null while the role is open. */
  shift: RosterShiftSchema.nullable(),
  /** Applicants who could be offered this role right now, best match first. Empty once it is filled. */
  candidates: z.array(z.object({ volunteerId: z.string(), name: z.string(), total: z.number() })),
});

export type RosterRole = z.infer<typeof RosterRoleSchema>;

/** The organiser's view of one posting: who holds each role and who could be offered the open ones. */
export const RosterSchema = z.object({
  postingId: z.string(),
  eventName: z.string(),
  date: z.iso.date().nullable(),
  applicantCount: z.number(),
  roles: z.array(RosterRoleSchema),
});

export type Roster = z.infer<typeof RosterSchema>;

const RoleRefSchema = z.object({ id: z.string(), title: z.string() });

/** What an organiser can do about one applicant right now. */
const StandingSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('can-offer') }),
  z.object({ kind: z.literal('has-shift'), roleTitle: z.string(), status: ShiftStatusSchema }),
  z.object({ kind: z.literal('released') }),
  z.object({ kind: z.literal('ineligible'), reason: z.string() }),
  z.object({ kind: z.literal('role-filled') }),
]);

const Ratio = z.number().min(0).max(1);

const LeaderboardRowSchema = z.object({
  rank: z.number(),
  volunteerId: z.string(),
  name: z.string(),
  daysWaiting: z.number(),
  /** The role this row is scored against. */
  scoredRole: RoleRefSchema,
  chosenRole: RoleRefSchema,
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
  standing: StandingSchema,
});

export type LeaderboardRow = z.infer<typeof LeaderboardRowSchema>;

export const LeaderboardSchema = z.array(LeaderboardRowSchema);

export const OfferInputSchema = z.object({ roleId: z.string(), volunteerId: z.string() });

export type OfferInput = z.infer<typeof OfferInputSchema>;

export const OfferSchema = z.object({ roleTitle: z.string(), volunteerName: z.string(), score: z.number() });

export const SuggestedOffersSchema = z.object({ offers: z.array(OfferSchema) });

export const VerificationInputSchema = z.object({
  onTime: z.boolean(),
  mentored: z.boolean(),
  feedback: z.boolean(),
});

export type VerificationInput = z.infer<typeof VerificationInputSchema>;

export const VerificationSchema = z.object({ pointsAwarded: z.number() });
