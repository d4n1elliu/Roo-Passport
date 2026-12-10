import { http, HttpResponse } from 'msw/http';
import { MY_METRICS_PATH, MY_PASSPORT_PATH, STANDINGS_PATH } from '../../api/volunteers';
import { API_BASE_URL } from '../../config';
import { forbidden, volunteerFor } from '../auth';
import { toPassport, toStandings, toVolunteerMetrics } from '../mappers';
import { loadState } from '../state';

export const volunteerHandlers = [
  http.get(`${API_BASE_URL}${MY_METRICS_PATH}`, ({ request }) => {
    const person = volunteerFor(request);
    return person ? HttpResponse.json(toVolunteerMetrics(loadState(), person)) : forbidden();
  }),

  http.get(`${API_BASE_URL}${MY_PASSPORT_PATH}`, ({ request }) => {
    const person = volunteerFor(request);
    return person ? HttpResponse.json(toPassport(loadState(), person)) : forbidden();
  }),

  http.get(`${API_BASE_URL}${STANDINGS_PATH}`, ({ request }) =>
    volunteerFor(request) ? HttpResponse.json(toStandings(loadState())) : forbidden(),
  ),
];
