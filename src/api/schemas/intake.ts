import { z } from 'zod';
import { RELIABILITY_TIERS } from '../../rules/reliability';

/** Starts every personal Passport code, which is how a scanner tells one from an event pass. */
export const PASSPORT_CODE_PREFIX = 'VP-ID-';

/** What an organiser sees after scanning a volunteer's personal Passport code, before adding them as an applicant. */
export const IntakePreviewSchema = z.object({
  passportCode: z.string(),
  name: z.string(),
  /** True when the volunteer has at least one verified shift. */
  returning: z.boolean(),
  reliability: z.enum(RELIABILITY_TIERS),
  tasks: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      /** Why this volunteer cannot take the task, or null when they can. */
      ineligibleReason: z.string().nullable(),
    }),
  ),
  slots: z.array(z.object({ id: z.string(), label: z.string(), isMain: z.boolean() })),
});

export type IntakePreview = z.infer<typeof IntakePreviewSchema>;

export const IntakeInputSchema = z.object({
  passportCode: z.string(),
  taskIds: z.array(z.string()).min(1, 'Choose at least one task.'),
  slotIds: z.array(z.string()).min(1, 'Choose at least one time they are available.'),
});

export type IntakeInput = z.infer<typeof IntakeInputSchema>;

export const IntakeResultSchema = z.object({ volunteerName: z.string() });
