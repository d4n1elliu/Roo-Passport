import { http, HttpResponse } from 'msw/http';
import { BriefingResultInputSchema, type Briefing } from '../../api/schemas/briefing';
import { LateInputSchema, type ReleaseResult } from '../../api/schemas/participation';
import { VerificationInputSchema } from '../../api/schemas/selection';
import { briefingPath, checkInPath, latePath, releasePath, verificationPath } from '../../api/shifts';
import { API_BASE_URL } from '../../config';
import { pointsFor } from '../../rules/points';
import { conflict, forbidden, invalid, isOrganiser, notFound, volunteerFor } from '../auth';
import { PEOPLE, type PersonId } from '../fixtures/people';
import { EVENTS, ROLES, type EventId, type RoleId } from '../fixtures/postings';
import { SCENARIOS } from '../fixtures/scenarios';
import { parseShiftId, toShift } from '../mappers';
import { candidates, offer } from '../selection';
import { loadState, saveState, type Assignment, type MockState } from '../state';

const SHIFT = ':shiftId';
const REPLACEMENT_REASON = 'Next on the waitlist after a release';

interface FoundShift {
  state: MockState;
  event: EventId;
  role: RoleId;
  assignment: Assignment;
}

function findShift(shiftId: unknown): FoundShift | null {
  const key = parseShiftId(shiftId);
  if (!key) return null;
  const state = loadState();
  const assignment = state.rosters[key.event].assignments[key.role];
  return assignment ? { state, ...key, assignment } : null;
}

/** The shift behind an id, but only when it belongs to this volunteer. */
function ownShift(shiftId: unknown, person: PersonId): FoundShift | null {
  const shift = findShift(shiftId);
  return shift?.assignment.person === person ? shift : null;
}

export const shiftHandlers = [
  http.post(`${API_BASE_URL}${releasePath(SHIFT)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const shift = ownShift(params.shiftId, person);
    if (!shift) return notFound('shift');
    const { state, event, role, assignment } = shift;
    if (assignment.status === 'checked-in' || assignment.status === 'verified') {
      return conflict('A shift cannot be released after check-in.');
    }

    const roster = state.rosters[event];
    delete roster.assignments[role];
    roster.released.push(person);
    // Ranked after the release is recorded, so the leaver is out of the pool.
    const next = candidates(state, event, role)[0];
    if (next) roster.assignments[role] = offer(state, event, role, next.person, REPLACEMENT_REASON);
    saveState(state);

    const result: ReleaseResult = { replacedBy: next ? PEOPLE[next.person].name : null };
    return HttpResponse.json(result);
  }),

  http.post(`${API_BASE_URL}${checkInPath(SHIFT)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const shift = ownShift(params.shiftId, person);
    if (!shift) return notFound('shift');
    const { state, event, role, assignment } = shift;
    if (assignment.status !== 'confirmed') return conflict('Only a confirmed shift can be checked in.');

    assignment.status = 'checked-in';
    saveState(state);
    return HttpResponse.json(toShift(state, event, role, assignment));
  }),

  http.put(`${API_BASE_URL}${latePath(SHIFT)}`, async ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const shift = ownShift(params.shiftId, person);
    if (!shift) return notFound('shift');
    const { state, event, role, assignment } = shift;
    const input = LateInputSchema.safeParse(await request.json());
    if (!input.success) return invalid('Say whether you are running late.');
    if (assignment.status !== 'confirmed') return conflict('Only a confirmed shift can be flagged as late.');

    assignment.late = input.data.late;
    saveState(state);
    return HttpResponse.json(toShift(state, event, role, assignment));
  }),

  http.get(`${API_BASE_URL}${briefingPath(SHIFT)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const shift = ownShift(params.shiftId, person);
    if (!shift) return notFound('shift');

    const briefing: Briefing = { roleTitle: ROLES[shift.role].title, scenarios: SCENARIOS[shift.role] };
    return HttpResponse.json(briefing);
  }),

  http.post(`${API_BASE_URL}${briefingPath(SHIFT)}`, async ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const shift = ownShift(params.shiftId, person);
    if (!shift) return notFound('shift');
    const { state, event, role, assignment } = shift;
    const input = BriefingResultInputSchema.safeParse(await request.json());
    if (!input.success || input.data.score > SCENARIOS[role].length) return invalid('That score is not possible.');
    if (assignment.status !== 'offered') return conflict('This briefing has already been completed.');

    assignment.status = 'confirmed';
    state.briefings.push({ person, event, eventName: EVENTS[event].name, role, score: input.data.score });
    saveState(state);
    return HttpResponse.json(toShift(state, event, role, assignment));
  }),

  http.post(`${API_BASE_URL}${verificationPath(SHIFT)}`, async ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const shift = findShift(params.shiftId);
    if (!shift) return notFound('shift');
    const { state, event, role, assignment } = shift;
    const input = VerificationInputSchema.safeParse(await request.json());
    if (!input.success) return invalid('Say what applied to this shift.');
    if (assignment.status !== 'checked-in') return conflict('This shift can no longer be verified.');

    assignment.status = 'verified';
    const points = pointsFor(input.data);
    state.records.push({
      person: assignment.person,
      event,
      eventName: EVENTS[event].name,
      date: EVENTS[event].date,
      role,
      hours: EVENTS[event].hours,
      points,
      ...input.data,
    });
    saveState(state);
    return HttpResponse.json({ pointsAwarded: points });
  }),
];
