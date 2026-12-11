import { http, HttpResponse } from 'msw/http';
import { DEMO_DATA_PATH, MISSION_PATH, MISSION_STAMPS_PATH } from '../../api/demo';
import { MissionStampInputSchema } from '../../api/schemas/mission';
import { API_BASE_URL } from '../../config';
import { meritsFor } from '../../rules/ledger';
import { pointsFor } from '../../rules/points';
import { accountFor, invalid, unauthorized } from '../auth';
import { MISSION } from '../fixtures/mission';
import { SEED_TASKS } from '../fixtures/postings';
import { addToLedger } from '../ledger';
import { toMission, toMissionStampResult } from '../mappers';
import { loadState, resetState, saveState } from '../state';

export const demoHandlers = [
  http.delete(`${API_BASE_URL}${DEMO_DATA_PATH}`, ({ request }) => {
    if (!accountFor(request)) return unauthorized();
    resetState();
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API_BASE_URL}${MISSION_PATH}`, ({ request }) =>
    accountFor(request) ? HttpResponse.json(toMission(loadState())) : unauthorized(),
  ),

  http.post(`${API_BASE_URL}${MISSION_STAMPS_PATH}`, async ({ request }) => {
    if (!accountFor(request)) return unauthorized();
    const input = MissionStampInputSchema.safeParse(await request.json());
    const person = [MISSION.buddy, ...MISSION.waitlist].find((id) => id === input.data?.volunteerId);
    if (!input.success || !person) return invalid('Name a volunteer from the mission.');

    const state = loadState();
    // Replaying the scenario must not stamp the same Passport twice.
    if (!state.records.some((record) => record.stamp && record.person === person)) {
      const recognition = { onTime: input.data.onTime, mentored: false, feedback: false };
      state.records.push({
        person,
        postingId: null,
        eventName: MISSION.event.name,
        date: MISSION.event.startDate,
        taskTitle: SEED_TASKS.buddy.title,
        skill: SEED_TASKS.buddy.skill,
        hours: MISSION.hours,
        points: pointsFor(recognition),
        ...recognition,
        stamp: true,
      });
      addToLedger(
        state,
        person,
        { eventName: MISSION.event.name, date: MISSION.event.startDate },
        meritsFor(recognition),
        'scenario',
      );
      saveState(state);
    }
    return HttpResponse.json(toMissionStampResult(state, person));
  }),
];
