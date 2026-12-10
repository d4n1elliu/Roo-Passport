import { http, HttpResponse } from 'msw/http';
import { LateInputSchema, type ReleaseResult } from '../../api/schemas/participation';
import { checkInPath, latePath, releasePath } from '../../api/shifts';
import { API_BASE_URL } from '../../config';
import { PEOPLE, type EventId, type PersonId, type RoleId } from '../../lib/data';
import { candidates, offer, type AppState, type Assignment } from '../../lib/logic';
import { loadState, saveState } from '../../lib/savedState';
import { forbidden, notFound, problem, volunteerFor } from '../auth';
import { parseShiftId, toShift } from '../mappers';

const SHIFT = ':shiftId';
const REPLACEMENT_REASON = 'Next on the waitlist after a release';

interface OwnShift {
  state: AppState;
  event: EventId;
  role: RoleId;
  assignment: Assignment;
}

/** The shift behind an id, but only when it belongs to this volunteer. */
function ownShift(shiftId: unknown, person: PersonId): OwnShift | null {
  const key = parseShiftId(shiftId);
  if (!key) return null;
  const state = loadState();
  const assignment = state.rosters[key.event].assignments[key.role];
  return assignment?.person === person ? { state, ...key, assignment } : null;
}

const wrongStatus = (detail: string) => problem(409, 'Not possible right now', detail);

export const shiftHandlers = [
  http.post(`${API_BASE_URL}${releasePath(SHIFT)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const shift = ownShift(params.shiftId, person);
    if (!shift) return notFound('shift');
    const { state, event, role, assignment } = shift;
    if (assignment.status === 'checked-in' || assignment.status === 'verified') {
      return wrongStatus('A shift cannot be released after check-in.');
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
    if (assignment.status !== 'confirmed') return wrongStatus('Only a confirmed shift can be checked in.');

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
    if (!input.success) return problem(400, 'Invalid request', 'Say whether you are running late.');
    if (assignment.status !== 'confirmed') return wrongStatus('Only a confirmed shift can be flagged as late.');

    assignment.late = input.data.late;
    saveState(state);
    return HttpResponse.json(toShift(state, event, role, assignment));
  }),
];
