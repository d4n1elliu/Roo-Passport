import { z } from 'zod';

/** The colour sets a volunteer's pixel character can wear. */
export const AVATAR_STYLES = ['coral', 'teal', 'yellow', 'blue', 'orange', 'pink'] as const;

export const NAME_MAX = 50;

/** How a volunteer appears on their Passport and to organisers. */
export const ProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(NAME_MAX, `Keep your name to ${NAME_MAX} characters or fewer.`),
  avatar: z.enum(AVATAR_STYLES),
});

export type Profile = z.infer<typeof ProfileSchema>;

/** One finished run of the Doors Open practice game. */
export const PracticeRunSchema = z.object({
  /** Whole seconds, at least 1. */
  seconds: z.number().int().min(1),
  retries: z.number().int().min(0),
});

export type PracticeRun = z.infer<typeof PracticeRunSchema>;

export const PracticeSummarySchema = z.object({
  runs: z.number(),
  /** null until the first run. */
  latest: PracticeRunSchema.nullable(),
});
