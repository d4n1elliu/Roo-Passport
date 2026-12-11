import { z } from 'zod';

export const ApplicationInputSchema = z.object({
  taskId: z.string(),
  /** Other tasks at this posting the volunteer would take if offered. May be empty. */
  alsoTaskIds: z.array(z.string()),
  slotIds: z.array(z.string()).min(1, 'Choose at least one time you are available.'),
  briefingAcknowledged: z.boolean().refine((ticked) => ticked, 'Tick the box to confirm you have read the briefing.'),
});

export type ApplicationInput = z.infer<typeof ApplicationInputSchema>;

export const ApplicationSchema = z.object({
  taskId: z.string(),
  alsoTaskIds: z.array(z.string()),
  slotIds: z.array(z.string()),
});

export type Application = z.infer<typeof ApplicationSchema>;

export const ShiftStatusSchema = z.enum(['offered', 'confirmed', 'checked-in', 'verified']);

export type ShiftStatus = z.infer<typeof ShiftStatusSchema>;

/**
 * Set when a volunteer answers an offer with "I can only arrive after briefing": 'asked' until the organiser
 * decides, then 'waiting' if the organiser keeps their place. null for everyone else.
 */
export const LateArrivalSchema = z.enum(['asked', 'waiting']).nullable();

export const ShiftSchema = z.object({
  id: z.string(),
  taskId: z.string(),
  status: ShiftStatusSchema,
  offerReason: z.string(),
  late: z.boolean(),
  lateArrival: LateArrivalSchema,
  /** The code on the volunteer's event pass. Issued when the briefing is done, so null until then. */
  passCode: z.string().nullable(),
  /** Quiz questions right on the first try. null until the quiz is done, and for a task that has no quiz. */
  briefing: z.object({ score: z.number(), outOf: z.number() }).nullable(),
  /** null until an organiser verifies the shift. */
  pointsAwarded: z.number().nullable(),
});

export type Shift = z.infer<typeof ShiftSchema>;

/** Where the signed-in volunteer stands with one posting. */
export const ParticipationSchema = z.object({
  application: ApplicationSchema.nullable(),
  shift: ShiftSchema.nullable(),
  /** True once they have handed a shift back. They cannot apply to this posting again. */
  released: z.boolean(),
  /** True when an organiser recorded that they missed a confirmed shift here. `released` is then true as well. */
  noShow: z.boolean(),
});

export type Participation = z.infer<typeof ParticipationSchema>;

export const LateInputSchema = z.object({ late: z.boolean() });

export const ReleaseResultSchema = z.object({
  /** Name of the volunteer the place was offered to next, or null when nobody eligible was waiting. */
  replacedBy: z.string().nullable(),
  /** Points taken off for releasing a confirmed spot at short notice. 0 when the release cost nothing. */
  pointsDeducted: z.number(),
});

export type ReleaseResult = z.infer<typeof ReleaseResultSchema>;

/** The organiser's answer to a late arrival: keep the volunteer's place, or offer it to the next person. */
export const LateArrivalDecisionSchema = z.object({ decision: z.enum(['wait', 'replace']) });

export type LateArrivalDecision = z.infer<typeof LateArrivalDecisionSchema>['decision'];

export const LateArrivalResultSchema = z.object({
  volunteerName: z.string(),
  /** Name of the volunteer now offered the place. null when the organiser chose to wait. */
  replacedBy: z.string().nullable(),
});

export type LateArrivalResult = z.infer<typeof LateArrivalResultSchema>;

/**
 * Why an organiser takes a volunteer off a shift: the briefing was never finished, or they did not turn up for a
 * confirmed shift.
 */
const RemovalReasonSchema = z.enum(['incomplete-briefing', 'no-show']);

export type RemovalReason = z.infer<typeof RemovalReasonSchema>;

export const RemovalInputSchema = z.object({ reason: RemovalReasonSchema });

export const RemovalResultSchema = z.object({
  volunteerName: z.string(),
  /** Name of the volunteer now offered the place, or null when nobody eligible was waiting. */
  replacedBy: z.string().nullable(),
});

export type RemovalResult = z.infer<typeof RemovalResultSchema>;
