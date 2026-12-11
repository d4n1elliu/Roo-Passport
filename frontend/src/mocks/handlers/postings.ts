import { http, HttpResponse } from 'msw/http';
import { POSTINGS_PATH, applicationsPath, myApplicationPath, participationPath, postingPath } from '../../api/postings';
import { ApplicationInputSchema, type Application } from '../../api/schemas/participation';
import { NewPostingSchema, type PostingSummary } from '../../api/schemas/posting';
import { API_BASE_URL } from '../../config';
import { accountFor, conflict, forbidden, invalid, isOrganiser, notFound, unauthorized, volunteerFor } from '../auth';
import { toMockPosting, toParticipation, toPosting } from '../mappers';
import { ineligibleReason, shiftOf } from '../selection';
import { loadState, saveState, type MockPosting } from '../state';

const POSTING = ':postingId';

const toSummary = ({ id, eventName }: MockPosting): PostingSummary => ({ id, eventName });

export const postingHandlers = [
  http.get(`${API_BASE_URL}${POSTINGS_PATH}`, ({ request }) => {
    if (!accountFor(request)) return unauthorized();
    return HttpResponse.json(loadState().postings.map(toSummary));
  }),

  http.post(`${API_BASE_URL}${POSTINGS_PATH}`, async ({ request }) => {
    if (!isOrganiser(request)) return forbidden();
    const input = NewPostingSchema.safeParse(await request.json());
    if (!input.success) return invalid('Check the event details, roles and tasks.');

    const state = loadState();
    const posting = toMockPosting(input.data);
    state.postings.push(posting);
    for (const { saveAsTemplate, ...role } of input.data.roles) {
      if (!saveAsTemplate) continue;
      const sameName = (template: { name: string }) => template.name.toLowerCase() === role.name.toLowerCase();
      state.templates = [...state.templates.filter((t) => !sameName(t)), { id: crypto.randomUUID(), ...role }];
    }
    saveState(state);
    return HttpResponse.json(toSummary(posting), { status: 201 });
  }),

  http.get(`${API_BASE_URL}${postingPath(POSTING)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const state = loadState();
    const posting = state.postings.find((p) => p.id === params.postingId);
    return posting ? HttpResponse.json(toPosting(state, posting, person)) : notFound('posting');
  }),

  http.get(`${API_BASE_URL}${participationPath(POSTING)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const state = loadState();
    const posting = state.postings.find((p) => p.id === params.postingId);
    return posting ? HttpResponse.json(toParticipation(state, posting, person)) : notFound('posting');
  }),

  http.post(`${API_BASE_URL}${applicationsPath(POSTING)}`, async ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const state = loadState();
    const posting = state.postings.find((p) => p.id === params.postingId);
    if (!posting) return notFound('posting');

    const input = ApplicationInputSchema.safeParse(await request.json());
    if (!input.success) return invalid('Check the task, briefing box and availability.');
    const task = posting.tasks.find((t) => t.id === input.data.taskId);
    // Stored in the posting's own order, whatever order the boxes were ticked in.
    const slotIds = posting.slots.map((slot) => slot.id).filter((id) => input.data.slotIds.includes(id));
    const alsoTasks = posting.tasks.filter((t) => t.id !== task?.id && input.data.alsoTaskIds.includes(t.id));
    const alsoKnown = input.data.alsoTaskIds.every((id) => posting.tasks.some((t) => t.id === id));
    if (!task || !alsoKnown || slotIds.length !== input.data.slotIds.length) return notFound('task or time');

    if (posting.released.includes(person)) return conflict('You released your spot at this event.');
    if (posting.applications[person] || shiftOf(posting, person)) {
      return conflict('You have already applied for this event.');
    }
    const blocked = [task, ...alsoTasks]
      .map((chosen) => ineligibleReason(state, posting, person, chosen))
      .find((reason) => reason !== null);
    if (blocked) return conflict(`${blocked}.`);

    const application: Application = { taskId: task.id, alsoTaskIds: alsoTasks.map((t) => t.id), slotIds };
    posting.applications[person] = application;
    saveState(state);
    return HttpResponse.json(application, { status: 201 });
  }),

  http.delete(`${API_BASE_URL}${myApplicationPath(POSTING)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const state = loadState();
    const posting = state.postings.find((p) => p.id === params.postingId);
    if (!posting) return notFound('posting');

    delete posting.applications[person];
    saveState(state);
    return new HttpResponse(null, { status: 204 });
  }),
];
