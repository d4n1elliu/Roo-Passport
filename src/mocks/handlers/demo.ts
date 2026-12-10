import { http, HttpResponse } from 'msw/http';
import { DEMO_DATA_PATH } from '../../api/demo';
import { API_BASE_URL } from '../../config';
import { accountFor, unauthorized } from '../auth';
import { resetState } from '../state';

export const demoHandlers = [
  http.delete(`${API_BASE_URL}${DEMO_DATA_PATH}`, ({ request }) => {
    if (!accountFor(request)) return unauthorized();
    resetState();
    return new HttpResponse(null, { status: 204 });
  }),
];
