import { http, HttpResponse } from 'msw/http';
import { EVENTS_PATH } from '../../api/events';
import { API_BASE_URL } from '../../config';
import { EVENTS } from '../fixtures/events';

export const eventHandlers = [http.get(`${API_BASE_URL}${EVENTS_PATH}`, () => HttpResponse.json(EVENTS))];
