import { z } from 'zod';

export const ApplicationInputSchema = z.object({
  taskId: z.string(),
  slotIds: z.array(z.string()).min(1, 'Choose at least one time you are available.'),
  briefingAcknowledged: z.boolean().refine((ticked) => ticked, 'Tick the box to confirm you have read the briefing.'),
});

export type ApplicationInput = z.infer<typeof ApplicationInputSchema>;

export const ApplicationSchema = z.object({
  taskId: z.string(),
  slotIds: z.array(z.string()),
});

export type Application = z.infer<typeof ApplicationSchema>;

export const ShiftStatusSchema = z.enum(['offered', 'confirmed', 'checked-in', 'verified']);

export type ShiftStatus = z.infer<typeof ShiftStatusSchema>;

export const ShiftSchema = z.object({
  id: z.string(),
  taskId: z.string(),
  status: ShiftStatusSchema,
  /** Why this volunteer was offered the shift, including their match score. */
  offerReason: z.string(),
  late: z.boolean(),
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
});

export type Participation = z.infer<typeof ParticipationSchema>;

export const LateInputSchema = z.object({ late: z.boolean() });

export const ReleaseResultSchema = z.object({
  /** Name of the volunteer the place was offered to next, or null when nobody eligible was waiting. */
  replacedBy: z.string().nullable(),
});

export type ReleaseResult = z.infer<typeof ReleaseResultSchema>;
