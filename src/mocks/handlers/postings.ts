import { http, HttpResponse } from 'msw/http';
import { POSTINGS_PATH, applicationsPath, myApplicationPath, participationPath, postingPath } from '../../api/postings';
import { ApplicationInputSchema, type Application } from '../../api/schemas/participation';
import type { PostingSummary } from '../../api/schemas/posting';
import { API_BASE_URL } from '../../config';
import { accountFor, conflict, forbidden, invalid, notFound, unauthorized, volunteerFor } from '../auth';
import { EVENT_IDS, EVENTS, SLOT_IDS, isEvent, isRole, isSlot } from '../fixtures/postings';
import { toParticipation, toPosting } from '../mappers';
import { assignmentOf, ineligibleReason } from '../selection';
import { loadState, saveState } from '../state';

const POSTING = ':postingId';

export const postingHandlers = [
  http.get(`${API_BASE_URL}${POSTINGS_PATH}`, ({ request }) => {
    if (!accountFor(request)) return unauthorized();
    const summaries: PostingSummary[] = EVENT_IDS.map((id) => ({ id, eventName: EVENTS[id].name }));
    return HttpResponse.json(summaries);
  }),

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
    if (!input.success) return invalid('Check the task, briefing box and availability.');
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
