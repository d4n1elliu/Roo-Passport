import { z } from 'zod';

export const ScenarioSchema = z.object({
  prompt: z.string(),
  options: z.array(z.string()),
  /** Index of the right option. */
  answer: z.number().int().min(0),
  /** Shown after a wrong answer as a nudge, and after the right one as the takeaway. */
  coaching: z.string(),
});

const RelayCardSchema = z.object({
  id: z.string(),
  label: z.string(),
  detail: z.string(),
  /** The id of the one destination this card belongs on. */
  destination: z.string(),
  /** Shown when the card is put on the wrong destination. */
  feedback: z.string(),
});

const RelayRoundSchema = z.object({
  id: z.string(),
  title: z.string(),
  instruction: z.string(),
  destinations: z.array(z.object({ id: z.string(), label: z.string() })),
  cards: z.array(RelayCardSchema),
});

export type RelayRound = z.infer<typeof RelayRoundSchema>;

export const BriefingSchema = z.object({
  taskTitle: z.string(),
  /** What the volunteer is asked to do, shown to read first when the task has no quiz. */
  duties: z.array(z.string()),
  scenarios: z.array(ScenarioSchema),
  /** The Skills Relay: rounds of cards to drag onto the right destination. Played after the quiz. */
  relay: z.array(RelayRoundSchema),
  /** One sentence shown before the relay starts, saying what it is built from. */
  relayIntro: z.string(),
  /** The organiser's own pages the relay draws on. Empty when it is built from the roster alone. */
  relayLinks: z.array(z.object({ label: z.string(), url: z.url() })),
});

export type Briefing = z.infer<typeof BriefingSchema>;

export const BriefingResultInputSchema = z.object({
  /** Quiz questions answered correctly on the first try. */
  score: z.number().int().min(0),
});
