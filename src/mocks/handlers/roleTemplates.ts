import { http, HttpResponse } from 'msw/http';
import { ROLE_TEMPLATES_PATH } from '../../api/roleTemplates';
import { API_BASE_URL } from '../../config';
import { forbidden, isOrganiser } from '../auth';
import { loadState } from '../state';

export const roleTemplateHandlers = [
  http.get(`${API_BASE_URL}${ROLE_TEMPLATES_PATH}`, ({ request }) => {
    if (!isOrganiser(request)) return forbidden();
    const byName = loadState().templates.sort((a, b) => a.name.localeCompare(b.name));
    return HttpResponse.json(byName);
  }),
];
