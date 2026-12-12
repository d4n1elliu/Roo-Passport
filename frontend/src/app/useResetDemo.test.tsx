import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { afterEach, expect, it } from 'vitest';
import { DEMO_DATA_PATH } from '../api/demo';
import { POSTINGS_PATH, getPosting, listPostings, participationPath, postingPath } from '../api/postings';
import { API_BASE_URL } from '../config';
import { notFound } from '../mocks/auth';
import { server } from '../mocks/server';
import { renderAt } from '../test/renderAt';
import { signInAs } from '../test/signInAs';

const NEW_ID = 'posting-after-reset';

afterEach(() => {
  localStorage.clear();
});

it('asks for nothing under an old id when a reset gives the postings new ones', async () => {
  signInAs('maya');
  const [first] = await listPostings();
  if (!first) throw new Error('The mock has no postings');
  const posting = await getPosting(first.id);
  renderAt('/volunteer');
  await screen.findByRole('heading', { level: 2, name: posting.eventName });

  const asked: string[] = [];
  const answer = (postingId: unknown, body: object) => {
    asked.push(String(postingId));
    return postingId === NEW_ID ? HttpResponse.json(body) : notFound('posting');
  };
  server.use(
    http.delete(`${API_BASE_URL}${DEMO_DATA_PATH}`, () => new HttpResponse(null, { status: 204 })),
    http.get(`${API_BASE_URL}${POSTINGS_PATH}`, () =>
      HttpResponse.json([{ id: NEW_ID, eventName: 'Fresh from the reset' }]),
    ),
    http.get(`${API_BASE_URL}${postingPath(':postingId')}`, ({ params }) =>
      answer(params.postingId, { ...posting, id: NEW_ID, eventName: 'Fresh from the reset' }),
    ),
    http.get(`${API_BASE_URL}${participationPath(':postingId')}`, ({ params }) =>
      answer(params.postingId, { application: null, shift: null, released: false, noShow: false }),
    ),
  );

  await userEvent.click(screen.getByRole('button', { name: 'Reset demo' }));

  expect(await screen.findByRole('heading', { level: 2, name: 'Fresh from the reset' })).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.getByRole('button', { name: 'Reset demo' })).toBeEnabled();
  });
  expect(asked).toEqual([NEW_ID, NEW_ID]);
});
