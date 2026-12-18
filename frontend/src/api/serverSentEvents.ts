const EVENT_END = '\n\n';
const EVENT_FIELD = 'event: ';
const DATA_FIELD = 'data: ';

interface ServerSentEvent {
  event: string;
  data: string;
}

function toEvent(block: string): ServerSentEvent {
  const lines = block.split('\n');
  return {
    event: lines.find((line) => line.startsWith(EVENT_FIELD))?.slice(EVENT_FIELD.length) ?? 'message',
    data: lines
      .filter((line) => line.startsWith(DATA_FIELD))
      .map((line) => line.slice(DATA_FIELD.length))
      .join('\n'),
  };
}

/**
 * Reads a text/event-stream body one event at a time. The browser's own EventSource cannot be used here, because
 * it cannot send the sign-in token or a request body.
 */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ServerSentEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let unread = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    // An event can arrive split across reads, so only whole ones are taken off the front.
    const blocks = (unread + decoder.decode(value, { stream: true })).split(EVENT_END);
    unread = blocks.pop() ?? '';
    for (const block of blocks) yield toEvent(block);
  }
}
