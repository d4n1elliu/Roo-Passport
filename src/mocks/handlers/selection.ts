import { http, HttpResponse } from 'msw/http';
import { CheckInInputSchema } from '../../api/schemas/checkIn';
import { IntakeInputSchema } from '../../api/schemas/intake';
import { OfferInputSchema } from '../../api/schemas/selection';
import { WeightsSchema } from '../../api/schemas/weights';
import {
  SCORE_AGAINST_PARAM,
  checkInsPath,
  eventMetricsPath,
  intakePath,
  leaderboardPath,
  offersPath,
  rosterPath,
  suggestedOffersPath,
  weightsPath,
} from '../../api/selection';
import { API_BASE_URL } from '../../config';
import { conflict, forbidden, invalid, isOrganiser, notFound } from '../auth';
import { isPerson, type PersonId } from '../fixtures/people';
import { nameOf, personWithPassportCode } from '../profile';
import { toEventMetrics, toIntakePreview, toLeaderboard, toRoster } from '../mappers';
import { candidates, choseTask, hasOpenSeat, ineligibleReason, invitable, offer, shiftOf } from '../selection';
import { loadState, saveState, type MockPosting, type MockShift, type MockState, type MockTask } from '../state';

const POSTING = ':postingId';
const TOP_REASON = 'Top of the leaderboard for this task';
const PICKED_REASON = 'Chosen by the organiser from the leaderboard';
const OUTSIDE_REASON = 'Chosen by the organiser, outside their task choices';
const INVITED_REASON = 'Direct invitation from the organiser';

const toOffer = (state: MockState, task: MockTask, made: MockShift) => ({
  taskTitle: task.title,
  volunteerName: nameOf(state, made.person),
  score: made.score,
});

/** Why a scanned volunteer cannot be added to this posting's applicants, or null when they can. */
function intakeBlock(state: MockState, posting: MockPosting, person: PersonId): string | null {
  const name = nameOf(state, person);
  if (posting.released.includes(person)) return `${name} released their spot at this event.`;
  if (posting.applications[person] || shiftOf(posting, person)) {
    return `${name} is already on this event's applicant list.`;
  }
  return null;
}

/** The organiser's posting from the address, with the state it belongs to, or null if there is no such posting. */
function findPosting(postingId: unknown) {
  const state = loadState();
  const posting = state.postings.find((p) => p.id === postingId);
  return posting ? { state, posting } : null;
}

export const selectionHandlers = [
  http.get(`${API_BASE_URL}${rosterPath(POSTING)}`, ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findPosting(params.postingId);
    return found ? HttpResponse.json(toRoster(found.state, found.posting)) : notFound('posting');
  }),

  http.get(`${API_BASE_URL}${eventMetricsPath(POSTING)}`, ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findPosting(params.postingId);
    return found ? HttpResponse.json(toEventMetrics(found.state, found.posting)) : notFound('posting');
  }),

  http.get(`${API_BASE_URL}${weightsPath(POSTING)}`, ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findPosting(params.postingId);
    return found ? HttpResponse.json(found.posting.weights) : notFound('posting');
  }),

  http.put(`${API_BASE_URL}${weightsPath(POSTING)}`, async ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findPosting(params.postingId);
    if (!found) return notFound('posting');
    const weights = WeightsSchema.safeParse(await request.json());
    if (!weights.success) return invalid('Each weight must be a whole number from 0 to 50.');

    found.posting.weights = weights.data;
    saveState(found.state);
    return HttpResponse.json(weights.data);
  }),

  http.get(`${API_BASE_URL}${leaderboardPath(POSTING)}`, ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findPosting(params.postingId);
    if (!found) return notFound('posting');
    const taskId = new URL(request.url).searchParams.get(SCORE_AGAINST_PARAM);
    const task = found.posting.tasks.find((t) => t.id === taskId);
    if (taskId !== null && !task) return notFound('task');
    return HttpResponse.json(toLeaderboard(found.state, found.posting, task ?? null));
  }),

  http.post(`${API_BASE_URL}${suggestedOffersPath(POSTING)}`, ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findPosting(params.postingId);
    if (!found) return notFound('posting');
    const { state, posting } = found;

    const offers = [];
    for (const task of posting.tasks) {
      while (hasOpenSeat(posting, task)) {
        // Re-ranked after each offer, so nobody is offered two shifts.
        const top = candidates(state, posting, task)[0];
        if (!top) break;
        const made = offer(state, posting, task, top.person, TOP_REASON);
        posting.shifts.push(made);
        offers.push(toOffer(state, task, made));
      }
    }
    saveState(state);
    return HttpResponse.json({ offers });
  }),

  http.post(`${API_BASE_URL}${offersPath(POSTING)}`, async ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findPosting(params.postingId);
    if (!found) return notFound('posting');
    const { state, posting } = found;
    const input = OfferInputSchema.safeParse(await request.json());
    if (!input.success) return invalid('Say which task to offer and to whom.');
    const { taskId, volunteerId } = input.data;
    const task = posting.tasks.find((t) => t.id === taskId);
    if (!task || !isPerson(volunteerId)) return notFound('task or volunteer');

    const ranked = candidates(state, posting, task);
    const invited = invitable(state, posting, task).includes(volunteerId);
    const applied = ranked.some((candidate) => candidate.person === volunteerId);
    if (!hasOpenSeat(posting, task) || !(applied || invited)) {
      return conflict(`${nameOf(state, volunteerId)} can no longer be offered ${task.title}.`);
    }
    const why = invited
      ? INVITED_REASON
      : !choseTask(posting.applications[volunteerId], task)
        ? OUTSIDE_REASON
        : ranked[0]?.person === volunteerId
          ? TOP_REASON
          : PICKED_REASON;
    const made = offer(state, posting, task, volunteerId, why);
    posting.shifts.push(made);
    saveState(state);
    return HttpResponse.json(toOffer(state, task, made), { status: 201 });
  }),

  http.get(`${API_BASE_URL}${intakePath(POSTING)}/:passportCode`, ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findPosting(params.postingId);
    if (!found) return notFound('posting');
    const person = personWithPassportCode(String(params.passportCode));
    if (!person) return notFound('volunteer profile for that Passport code');
    const blocked = intakeBlock(found.state, found.posting, person);
    return blocked ? conflict(blocked) : HttpResponse.json(toIntakePreview(found.state, found.posting, person));
  }),

  http.post(`${API_BASE_URL}${intakePath(POSTING)}`, async ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findPosting(params.postingId);
    if (!found) return notFound('posting');
    const { state, posting } = found;
    const input = IntakeInputSchema.safeParse(await request.json());
    if (!input.success) return invalid('Choose at least one task and one time.');
    const person = personWithPassportCode(input.data.passportCode);
    if (!person) return notFound('volunteer profile for that Passport code');
    const blocked = intakeBlock(state, posting, person);
    if (blocked) return conflict(blocked);

    // Stored in the posting's own order, whatever order the boxes were ticked in.
    const tasks = posting.tasks.filter((task) => input.data.taskIds.includes(task.id));
    const slotIds = posting.slots.map((slot) => slot.id).filter((id) => input.data.slotIds.includes(id));
    const [first, ...others] = tasks;
    if (!first || tasks.length !== input.data.taskIds.length || slotIds.length !== input.data.slotIds.length) {
      return notFound('task or time');
    }
    const reason = tasks.map((task) => ineligibleReason(state, posting, person, task)).find((r) => r !== null);
    if (reason) return conflict(`${reason}.`);

    posting.applications[person] = { taskId: first.id, alsoTaskIds: others.map((task) => task.id), slotIds };
    saveState(state);
    return HttpResponse.json({ volunteerName: nameOf(state, person) }, { status: 201 });
  }),

  http.post(`${API_BASE_URL}${checkInsPath(POSTING)}`, async ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findPosting(params.postingId);
    if (!found) return notFound('posting');
    const input = CheckInInputSchema.safeParse(await request.json());
    if (!input.success) return invalid('Enter the pass code.');

    const { state, posting } = found;
    const shift = posting.shifts.find((s) => s.passCode === input.data.passCode);
    const task = posting.tasks.find((t) => t.id === shift?.taskId);
    if (!shift || !task) return notFound('pass for this event');
    const volunteerName = nameOf(state, shift.person);
    // A pass exists only once the briefing is done, so a shift that is not confirmed is already past check-in.
    if (shift.status !== 'confirmed') return conflict(`${volunteerName} is already checked in.`);

    shift.status = 'checked-in';
    saveState(state);
    return HttpResponse.json({ volunteerName, taskTitle: task.title });
  }),
];
