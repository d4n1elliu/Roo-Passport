import { get, send } from './client';
import { AssistantChunkSchema, AssistantStatusSchema, type AssistantMessage } from './schemas/assistant';
import { readEvents } from './serverSentEvents';

export const ASSISTANT_PATH = '/assistant';
export const ASSISTANT_MESSAGES_PATH = '/assistant/messages';

const ERROR_EVENT = 'error';

export const getAssistantStatus = () => get(ASSISTANT_PATH, AssistantStatusSchema);

/** Sends the conversation and yields the answer a few words at a time, as the model writes it. */
export async function* askAssistant(messages: AssistantMessage[]): AsyncGenerator<string> {
  const response = await send('POST', ASSISTANT_MESSAGES_PATH, { messages });
  if (!response.body) return;
  for await (const { event, data } of readEvents(response.body)) {
    const { text } = AssistantChunkSchema.parse(JSON.parse(data));
    // The answer had already started, so the server could only report the failure as a last event.
    if (event === ERROR_EVENT) throw new Error(text);
    yield text;
  }
}
