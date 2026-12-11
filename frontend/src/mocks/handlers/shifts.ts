import { http, HttpResponse } from 'msw/http';
import { BriefingResultInputSchema } from '../../api/schemas/briefing';
import {
  LateArrivalDecisionSchema,
  LateInputSchema,
  RemovalInputSchema,
  type LateArrivalResult,
  type RemovalResult,
  type ReleaseResult,
} from '../../api/schemas/participation';
import { VerificationInputSchema } from '../../api/schemas/selection';
import {
  briefingPath,
  lateArrivalDecisionPath,
  lateArrivalPath,
  latePath,
  releasePath,
  removalPath,
  verificationPath,
} from '../../api/shifts';
import { API_BASE_URL } from '../../config';
import { DEMERITS, isLateRelease, meritsFor } from '../../rules/ledger';
import { pointsFor } from '../../rules/points';
import { conflict, forbidden, invalid, isOrganiser, notFound, volunteerFor } from '../auth';
import { type PersonId } from '../fixtures/people';
import { addToLedger, hoursBeforeMeeting } from '../ledger';
import { nameOf } from '../profile';
import { issuePassCode } from '../passCode';
import { toBriefing, toShift } from '../mappers';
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

/**
 * Takes a volunteer off their shift and offers the place to the next eligible applicant, by the same ranking as any
 * other offer. Returns that applicant's name, or null when nobody eligible is waiting.
 */
function handOn(state: MockState, posting: MockPosting, task: MockTask, shift: MockShift): string | null {
  posting.shifts = posting.shifts.filter((s) => s.id !== shift.id);
  posting.released.push(shift.person);
  // Ranked after the release is recorded, so the leaver is out of the pool.
  const next = candidates(state, posting, task)[0];
  if (!next) return null;
  posting.shifts.push(offer(state, posting, task, next.person, REPLACEMENT_REASON));
  return nameOf(state, next.person);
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

    // Declining an offer costs nothing: only a spot the volunteer had confirmed can be released late.
    const late = shift.status === 'confirmed' && isLateRelease(hoursBeforeMeeting(posting));
    if (late) addToLedger(state, person, posting, ['late-release'], 'volunteer');
    const next = handOn(state, posting, task, shift);
    saveState(state);

    const result: ReleaseResult = { replacedBy: next, pointsDeducted: late ? DEMERITS.lateRelease : 0 };
    return HttpResponse.json(result);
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

  http.post(`${API_BASE_URL}${lateArrivalPath(SHIFT)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const found = ownShift(params.shiftId, person);
    if (!found) return notFound('shift');
    const { state, posting, shift } = found;
    if (shift.status !== 'offered' || shift.lateArrival !== null) {
      return conflict('Only a new offer can be answered with a late arrival.');
    }

    shift.lateArrival = 'asked';
    // Counted as late from here on, so "on time" starts unticked when the shift is verified.
    shift.late = true;
    saveState(state);
    return HttpResponse.json(toShift(state, posting, shift));
  }),

  http.put(`${API_BASE_URL}${lateArrivalDecisionPath(SHIFT)}`, async ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findShift(params.shiftId);
    if (!found) return notFound('shift');
    const { state, posting, task, shift } = found;
    const input = LateArrivalDecisionSchema.safeParse(await request.json());
    if (!input.success) return invalid('Choose to wait or to offer the place to the next person.');
    if (shift.lateArrival !== 'asked') return conflict('There is no late arrival to decide for this shift.');

    const volunteerName = nameOf(state, shift.person);
    const result: LateArrivalResult = { volunteerName, replacedBy: null };
    if (input.data.decision === 'wait') {
      shift.lateArrival = 'waiting';
    } else {
      result.replacedBy = handOn(state, posting, task, shift);
      // Nothing is saved, so the late volunteer keeps the place when there is nobody to give it to.
      if (result.replacedBy === null) return conflict('Nobody else eligible is waiting for this task.');
      addToLedger(state, shift.person, posting, ['late-replaced'], 'organiser');
    }
    saveState(state);
    return HttpResponse.json(result);
  }),

  http.post(`${API_BASE_URL}${removalPath(SHIFT)}`, async ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const found = findShift(params.shiftId);
    if (!found) return notFound('shift');
    const { state, posting, task, shift } = found;
    const input = RemovalInputSchema.safeParse(await request.json());
    if (!input.success) return invalid('Say why the volunteer is being taken off the shift.');

    if (input.data.reason === 'no-show') {
      if (shift.status !== 'confirmed') return conflict('Only a confirmed shift can be recorded as a no-show.');
      posting.noShows.push(shift.person);
      addToLedger(state, shift.person, posting, ['no-show'], 'organiser');
    } else if (shift.status !== 'offered') {
      return conflict('The briefing for this shift is already done.');
    }

    const result: RemovalResult = {
      volunteerName: nameOf(state, shift.person),
      replacedBy: handOn(state, posting, task, shift),
    };
    saveState(state);
    return HttpResponse.json(result);
  }),

  http.get(`${API_BASE_URL}${briefingPath(SHIFT)}`, ({ request, params }) => {
    const person = volunteerFor(request);
    if (!person) return forbidden();
    const found = ownShift(params.shiftId, person);
    if (!found) return notFound('shift');

    return HttpResponse.json(toBriefing(found.posting, found.task));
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
    if (shift.lateArrival === 'asked') return conflict('The organiser has not decided on your late arrival yet.');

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
      stamp: false,
    });
    addToLedger(
      state,
      shift.person,
      posting,
      // Lateness the volunteer flagged ahead costs nothing beyond missing the on-time points.
      [...meritsFor(input.data), ...(!input.data.onTime && !shift.late ? (['late-unflagged'] as const) : [])],
      'organiser',
    );
    saveState(state);
    return HttpResponse.json({ pointsAwarded: points });
  }),
];
