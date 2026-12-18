import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ASSISTANT_MESSAGES_PATH, ASSISTANT_PATH } from '../../api/assistant';
import { API_BASE_URL } from '../../config';
import { streamed, textEvent } from '../../mocks/handlers/assistant';
import { server } from '../../mocks/server';
import { renderAt } from '../../test/renderAt';
import { signInAs } from '../../test/signInAs';

beforeEach(() => {
  signInAs('maya');
});

afterEach(() => {
  localStorage.clear();
});

async function openAssistant() {
  renderAt('/volunteer');
  await userEvent.click(await screen.findByRole('button', { name: 'Ask Roo' }));
  return within(screen.getByRole('log', { name: 'Conversation' }));
}

describe('the assistant', () => {
  it('shows the question and the answer once its pieces have arrived', async () => {
    const conversation = await openAssistant();

    await userEvent.type(screen.getByRole('textbox', { name: 'Your question' }), 'How many points until Bronze?');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(await conversation.findByText('You have 0 points, so Bronze is next.')).toBeInTheDocument();
    expect(conversation.getByText('How many points until Bronze?')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Your question' })).toHaveValue('');
  });

  it('sends the whole conversation with each new question', async () => {
    const sent: unknown[] = [];
    server.use(
      http.post(`${API_BASE_URL}${ASSISTANT_MESSAGES_PATH}`, async ({ request }) => {
        sent.push(await request.json());
        return streamed(textEvent('Bronze.'));
      }),
    );
    const conversation = await openAssistant();

    await userEvent.click(screen.getByRole('button', { name: 'Which tasks can I take?' }));
    await conversation.findByText('Bronze.');
    await userEvent.type(screen.getByRole('textbox', { name: 'Your question' }), 'And after that?{Enter}');
    await conversation.findByText('And after that?');

    expect(sent.at(-1)).toEqual({
      messages: [
        { role: 'user', text: 'Which tasks can I take?' },
        { role: 'assistant', text: 'Bronze.' },
        { role: 'user', text: 'And after that?' },
      ],
    });
  });

  it('drops a half-written answer and shows why when the model fails part-way', async () => {
    server.use(
      http.post(`${API_BASE_URL}${ASSISTANT_MESSAGES_PATH}`, () =>
        streamed(`${textEvent('You have')}event: error\ndata: {"text":"The assistant could not answer just now."}\n\n`),
      ),
    );
    const conversation = await openAssistant();

    await userEvent.click(screen.getByRole('button', { name: 'Which tasks can I take?' }));

    expect(await conversation.findByText('The assistant could not answer just now.')).toBeInTheDocument();
    expect(conversation.queryByText('You have')).not.toBeInTheDocument();
  });

  it('shows the reason when too many questions have been asked', async () => {
    server.use(
      http.post(`${API_BASE_URL}${ASSISTANT_MESSAGES_PATH}`, () =>
        HttpResponse.json(
          { title: 'Too many questions', status: 429, detail: 'Try again in a few minutes.' },
          { status: 429 },
        ),
      ),
    );
    const conversation = await openAssistant();

    await userEvent.click(screen.getByRole('button', { name: 'Which tasks can I take?' }));

    expect(await conversation.findByText('Try again in a few minutes.')).toBeInTheDocument();
  });

  it('is left out of the page on a server that has no assistant', async () => {
    server.use(http.get(`${API_BASE_URL}${ASSISTANT_PATH}`, () => HttpResponse.json({ available: false })));
    renderAt('/volunteer');

    await screen.findByRole('heading', { name: 'Check-in buddy' });

    expect(screen.queryByRole('button', { name: 'Ask Roo' })).not.toBeInTheDocument();
  });

  it('is not offered to an organiser', async () => {
    signInAs('priya');
    renderAt('/organiser');

    await screen.findByRole('heading', { name: 'Organiser', level: 1 });

    expect(screen.queryByRole('button', { name: 'Ask Roo' })).not.toBeInTheDocument();
  });
});
