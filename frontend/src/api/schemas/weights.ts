import { z } from 'zod';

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
