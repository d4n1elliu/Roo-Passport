import { z } from 'zod';

/** The error body every endpoint returns, following RFC 9457 problem details. */
export const ProblemSchema = z.object({
  title: z.string(),
  status: z.number(),
  detail: z.string().optional(),
});
