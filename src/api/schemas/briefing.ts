import { z } from 'zod';

export const ScenarioSchema = z.object({
  prompt: z.string(),
  options: z.array(z.string()),
  /** Index of the right option. */
  answer: z.number().int().min(0),
  /** Shown after a wrong answer as a nudge, and after the right one as the takeaway. */
  coaching: z.string(),
});

const GameCardSchema = z.object({
  id: z.string(),
  /** The text on the card, or an HH:mm time when `isTime` is set. */
  value: z.string(),
  isTime: z.boolean(),
});

/** The matching game: each question takes exactly one card. There can be more cards than questions. */
const GameSchema = z.object({
  slots: z.array(z.object({ id: z.string(), prompt: z.string(), answer: z.string() })),
  cards: z.array(GameCardSchema),
});

export type BriefingGame = z.infer<typeof GameSchema>;

export const BriefingSchema = z.object({
  taskTitle: z.string(),
  /** What the volunteer is asked to do, shown to read first when the task has no quiz. */
  duties: z.array(z.string()),
  scenarios: z.array(ScenarioSchema),
  game: GameSchema,
});

export type Briefing = z.infer<typeof BriefingSchema>;

export const BriefingResultInputSchema = z.object({
  /** Quiz questions answered correctly on the first try. */
  score: z.number().int().min(0),
});
