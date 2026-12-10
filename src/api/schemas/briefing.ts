import { z } from 'zod';

export const ScenarioSchema = z.object({
  prompt: z.string(),
  options: z.array(z.string()),
  /** Index of the right option. */
  answer: z.number().int().min(0),
  /** Shown after a wrong answer as a nudge, and after the right one as the takeaway. */
  coaching: z.string(),
});

export const BriefingSchema = z.object({
  taskTitle: z.string(),
  /** What the volunteer is asked to do, shown when the task has no scenarios to play. */
  duties: z.array(z.string()),
  scenarios: z.array(ScenarioSchema),
});

export type Briefing = z.infer<typeof BriefingSchema>;

export const BriefingResultInputSchema = z.object({
  /** Quiz questions answered correctly on the first try. */
  score: z.number().int().min(0),
});
