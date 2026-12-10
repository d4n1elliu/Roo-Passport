import { http, HttpResponse } from 'msw/http';
import { MY_METRICS_PATH } from '../../api/volunteers';
import { API_BASE_URL } from '../../config';
import { loadState } from '../../lib/savedState';
import { forbidden, volunteerFor } from '../auth';
import { toVolunteerMetrics } from '../mappers';

export const volunteerHandlers = [
  http.get(`${API_BASE_URL}${MY_METRICS_PATH}`, ({ request }) => {
    const person = volunteerFor(request);
    return person ? HttpResponse.json(toVolunteerMetrics(loadState(), person)) : forbidden();
  }),
];
