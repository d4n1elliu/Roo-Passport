import { http, HttpResponse } from 'msw/http';
import { PracticeRunSchema, ProfileSchema } from '../../api/schemas/profile';
import {
  MY_METRICS_PATH,
  MY_PASSPORT_PATH,
  MY_PRACTICE_RUNS_PATH,
  MY_PROFILE_PATH,
  STANDINGS_PATH,
} from '../../api/volunteers';
import { API_BASE_URL } from '../../config';
import { forbidden, invalid, volunteerFor } from '../auth';
import { toPassport, toPracticeSummary, toStandings, toVolunteerMetrics } from '../mappers';
import { loadState, saveState } from '../state';

export const volunteerHandlers = [
  http.get(`${API_BASE_URL}${MY_METRICS_PATH}`, ({ request }) => {
    const person = volunteerFor(request);
    return person ? HttpResponse.json(toVolunteerMetrics(loadState(), person)) : forbidden();
  }),

  http.get(`${API_BASE_URL}${MY_PASSPORT_PATH}`, ({ request }) => {
    const person = volunteerFor(request);
    return person ? HttpResponse.json(toPassport(loadState(), person)) : forbidden();
  }),

  http.put(`${API_BASE_URL}${MY_PROFILE_PATH}`, async ({ request }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const profile = ProfileSchema.safeParse(await request.json());
    if (!profile.success) return invalid('Enter your name and choose an avatar.');

    const state = loadState();
    state.profiles[person] = profile.data;
    saveState(state);
    return HttpResponse.json(profile.data);
  }),

  http.post(`${API_BASE_URL}${MY_PRACTICE_RUNS_PATH}`, async ({ request }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const run = PracticeRunSchema.safeParse(await request.json());
    if (!run.success) return invalid('Send the seconds and retries of the run.');

    const state = loadState();
    state.practiceRuns.push({ person, ...run.data });
    saveState(state);
    return HttpResponse.json(toPracticeSummary(state, person), { status: 201 });
  }),

  http.get(`${API_BASE_URL}${STANDINGS_PATH}`, ({ request }) =>
    volunteerFor(request) ? HttpResponse.json(toStandings(loadState())) : forbidden(),
  ),
];
