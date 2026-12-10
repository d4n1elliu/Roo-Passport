import { z } from 'zod';

const ScenarioSchema = z.object({
  prompt: z.string(),
  options: z.array(z.string()),
  /** Index of the right option. */
  answer: z.number().int().min(0),
  /** Shown after a wrong answer as a nudge, and after the right one as the takeaway. */
  coaching: z.string(),
});

export const BriefingSchema = z.object({ roleTitle: z.string(), scenarios: z.array(ScenarioSchema) });

export type Briefing = z.infer<typeof BriefingSchema>;

export const BriefingResultInputSchema = z.object({
  /** Scenarios answered correctly on the first try. */
  score: z.number().int().min(0),
});
