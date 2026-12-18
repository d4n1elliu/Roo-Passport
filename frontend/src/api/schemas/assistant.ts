import { z } from 'zod';

/** False on a server with no key for the model, where the assistant is left out of the page. */
export const AssistantStatusSchema = z.object({ available: z.boolean() });

export const AssistantChunkSchema = z.object({ text: z.string() });

export interface AssistantMessage {
  role: 'user' | 'assistant';
  text: string;
}
