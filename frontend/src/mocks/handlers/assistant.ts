import { http, HttpResponse } from 'msw/http';
import { ASSISTANT_MESSAGES_PATH, ASSISTANT_PATH } from '../../api/assistant';
import { API_BASE_URL } from '../../config';
import { forbidden, volunteerFor } from '../auth';

const EVENT_STREAM = { 'Content-Type': 'text/event-stream' };

/** An answer as the API streams it. The pieces are cut mid-event, as a network may cut them. */
export function streamed(events: string): Response {
  const middle = Math.floor(events.length / 2);
  const encoder = new TextEncoder();
  return new HttpResponse(
    new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(events.slice(0, middle)));
        controller.enqueue(encoder.encode(events.slice(middle)));
        controller.close();
      },
    }),
    { headers: EVENT_STREAM },
  );
}

export const textEvent = (text: string): string => `event: text\ndata: ${JSON.stringify({ text })}\n\n`;

export const assistantHandlers = [
  http.get(`${API_BASE_URL}${ASSISTANT_PATH}`, ({ request }) =>
    volunteerFor(request) ? HttpResponse.json({ available: true }) : forbidden(),
  ),

  http.post(`${API_BASE_URL}${ASSISTANT_MESSAGES_PATH}`, ({ request }) =>
    volunteerFor(request) ? streamed(textEvent('You have 0 points, ') + textEvent('so Bronze is next.')) : forbidden(),
  ),
];
