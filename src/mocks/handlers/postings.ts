import { http, HttpResponse } from 'msw/http';
import { applicationsPath, myApplicationPath, participationPath, postingPath } from '../../api/postings';
import { ApplicationInputSchema, type Application } from '../../api/schemas/participation';
import { API_BASE_URL } from '../../config';
import { SLOT_IDS, isEvent, isRole, isSlot } from '../../lib/data';
import { assignmentOf, ineligibleReason } from '../../lib/logic';
import { loadState, saveState } from '../../lib/savedState';
import { forbidden, notFound, problem, volunteerFor } from '../auth';
import { toParticipation, toPosting } from '../mappers';

const POSTING = ':postingId';

const conflict = (detail: string) => problem(409, 'Cannot apply', detail);

export const postingHandlers = [
  http.get(`${API_BASE_URL}${postingPath(POSTING)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const { postingId } = params;
    if (!isEvent(postingId)) return notFound('posting');
    return HttpResponse.json(toPosting(loadState(), postingId, person));
  }),

  http.get(`${API_BASE_URL}${participationPath(POSTING)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const { postingId } = params;
    if (!isEvent(postingId)) return notFound('posting');
    return HttpResponse.json(toParticipation(loadState(), postingId, person));
  }),

  http.post(`${API_BASE_URL}${applicationsPath(POSTING)}`, async ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const { postingId } = params;
    if (!isEvent(postingId)) return notFound('posting');

    const input = ApplicationInputSchema.safeParse(await request.json());
    if (!input.success) return problem(400, 'Invalid application', 'Check the task, briefing box and availability.');
    const { roleId, slotIds } = input.data;
    if (!isRole(roleId) || !slotIds.every(isSlot)) return notFound('task or time');

    const state = loadState();
    const roster = state.rosters[postingId];
    if (roster.released.includes(person)) return conflict('You released your spot at this event.');
    if (roster.requests[person] || assignmentOf(state, postingId, person)) {
      return conflict('You have already applied for this event.');
    }
    const blocked = ineligibleReason(state, person, roleId);
    if (blocked) return conflict(`${blocked}.`);

    // Stored in the event's own order, whatever order the boxes were ticked in.
    const slots = SLOT_IDS.filter((slot) => slotIds.includes(slot));
    roster.requests[person] = { role: roleId, slots, briefingAck: true };
    saveState(state);

    const application: Application = { roleId, slotIds: slots };
    return HttpResponse.json(application, { status: 201 });
  }),

  http.delete(`${API_BASE_URL}${myApplicationPath(POSTING)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const { postingId } = params;
    if (!isEvent(postingId)) return notFound('posting');

    const state = loadState();
    delete state.rosters[postingId].requests[person];
    saveState(state);
    return new HttpResponse(null, { status: 204 });
  }),
];
