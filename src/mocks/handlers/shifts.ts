import { http, HttpResponse } from 'msw/http';
import { BriefingResultInputSchema, type Briefing } from '../../api/schemas/briefing';
import { LateInputSchema, type ReleaseResult } from '../../api/schemas/participation';
import { VerificationInputSchema } from '../../api/schemas/selection';
import { briefingPath, checkInPath, latePath, releasePath, verificationPath } from '../../api/shifts';
import { API_BASE_URL } from '../../config';
import { pointsFor } from '../../rules/points';
import { conflict, forbidden, invalid, isOrganiser, notFound, volunteerFor } from '../auth';
import { PEOPLE, type PersonId } from '../fixtures/people';
import { issuePassCode } from '../passCode';
import { toShift } from '../mappers';
import { candidates, offer } from '../selection';
import { loadState, saveState, type MockPosting, type MockShift, type MockState, type MockTask } from '../state';

const SHIFT = ':shiftId';
const REPLACEMENT_REASON = 'Next on the waitlist after a release';

interface FoundShift {
  state: MockState;
  posting: MockPosting;
  task: MockTask;
  shift: MockShift;
}

function findShift(shiftId: unknown): FoundShift | null {
  const state = loadState();
  for (const posting of state.postings) {
    const shift = posting.shifts.find((s) => s.id === shiftId);
    const task = posting.tasks.find((t) => t.id === shift?.taskId);
    if (shift && task) return { state, posting, task, shift };
  }
  return null;
}

/** The shift behind an id, but only when it belongs to this volunteer. */
function ownShift(shiftId: unknown, person: PersonId): FoundShift | null {
  const found = findShift(shiftId);
  return found?.shift.person === person ? found : null;
}

export const shiftHandlers = [
  http.post(`${API_BASE_URL}${releasePath(SHIFT)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const found = ownShift(params.shiftId, person);
    if (!found) return notFound('shift');
    const { state, posting, task, shift } = found;
    if (shift.status === 'checked-in' || shift.status === 'verified') {
      return conflict('A shift cannot be released after check-in.');
    }

    posting.shifts = posting.shifts.filter((s) => s.id !== shift.id);
    posting.released.push(person);
    // Ranked after the release is recorded, so the leaver is out of the pool.
    const next = candidates(state, posting, task)[0];
    if (next) posting.shifts.push(offer(state, posting, task, next.person, REPLACEMENT_REASON));
    saveState(state);

    const result: ReleaseResult = { replacedBy: next ? PEOPLE[next.person].name : null };
    return HttpResponse.json(result);
  }),

  http.post(`${API_BASE_URL}${checkInPath(SHIFT)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const found = ownShift(params.shiftId, person);
    if (!found) return notFound('shift');
    const { state, posting, shift } = found;
    if (shift.status !== 'confirmed') return conflict('Only a confirmed shift can be checked in.');

    shift.status = 'checked-in';
    saveState(state);
    return HttpResponse.json(toShift(state, posting, shift));
  }),

  http.put(`${API_BASE_URL}${latePath(SHIFT)}`, async ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const found = ownShift(params.shiftId, person);
    if (!found) return notFound('shift');
    const { state, posting, shift } = found;
    const input = LateInputSchema.safeParse(await request.json());
    if (!input.success) return invalid('Say whether you are running late.');
    if (shift.status !== 'confirmed') return conflict('Only a confirmed shift can be flagged as late.');

    shift.late = input.data.late;
    saveState(state);
    return HttpResponse.json(toShift(state, posting, shift));
  }),

  http.get(`${API_BASE_URL}${briefingPath(SHIFT)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const found = ownShift(params.shiftId, person);
    if (!found) return notFound('shift');

    const { title, duties, scenarios } = found.task;
    const briefing: Briefing = { taskTitle: title, duties, scenarios };
    return HttpResponse.json(briefing);
  }),

  http.post(`${API_BASE_URL}${briefingPath(SHIFT)}`, async ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const found = ownShift(params.shiftId, person);
    if (!found) return notFound('shift');
    const { state, posting, task, shift } = found;
    const outOf = task.scenarios.length;
    const input = BriefingResultInputSchema.safeParse(await request.json());
    if (!input.success || input.data.score > outOf) return invalid('That score is not possible.');
    if (shift.status !== 'offered') return conflict('This briefing has already been completed.');

    shift.status = 'confirmed';
    shift.passCode = issuePassCode();
    // A briefing with no scenarios has no score, so it leaves no result to average or reward.
    if (outOf > 0) {
      state.briefings.push({
        person,
        postingId: posting.id,
        eventName: posting.eventName,
        taskTitle: task.title,
        score: input.data.score,
        outOf,
      });
    }
    saveState(state);
    return HttpResponse.json(toShift(state, posting, shift));
  }),

  http.post(`${API_BASE_URL}${verificationPath(SHIFT)}`, async ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findShift(params.shiftId);
    if (!found) return notFound('shift');
    const { state, posting, task, shift } = found;
    const input = VerificationInputSchema.safeParse(await request.json());
    if (!input.success) return invalid('Say what applied to this shift.');
    if (shift.status !== 'checked-in') return conflict('This shift can no longer be verified.');

    shift.status = 'verified';
    const points = pointsFor(input.data);
    state.records.push({
      person: shift.person,
      postingId: posting.id,
      eventName: posting.eventName,
      date: posting.date,
      taskTitle: task.title,
      skill: task.skill,
      hours: posting.hours,
      points,
      ...input.data,
    });
    saveState(state);
    return HttpResponse.json({ pointsAwarded: points });
  }),
];
