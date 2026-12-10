import { http, HttpResponse } from 'msw/http';
import { OfferInputSchema, WeightsSchema } from '../../api/schemas/selection';
import {
  SCORE_AGAINST_PARAM,
  leaderboardPath,
  offersPath,
  rosterPath,
  suggestedOffersPath,
  weightsPath,
} from '../../api/selection';
import { API_BASE_URL } from '../../config';
import { conflict, forbidden, invalid, isOrganiser, notFound } from '../auth';
import { PEOPLE, isPerson } from '../fixtures/people';
import { ROLE_IDS, ROLES, isEvent, isRole } from '../fixtures/postings';
import { toLeaderboard, toRoster } from '../mappers';
import { candidates, offer } from '../selection';
import { loadState, saveState, type Assignment } from '../state';

const POSTING = ':postingId';
const TOP_REASON = 'Top of the leaderboard for this task';
const PICKED_REASON = 'Chosen by the organiser from the leaderboard';

const toOffer = (roleId: (typeof ROLE_IDS)[number], made: Assignment) => ({
  roleTitle: ROLES[roleId].title,
  volunteerName: PEOPLE[made.person].name,
  score: made.score,
});

export const selectionHandlers = [
  http.get(`${API_BASE_URL}${rosterPath(POSTING)}`, ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const { postingId } = params;
    return isEvent(postingId) ? HttpResponse.json(toRoster(loadState(), postingId)) : notFound('posting');
  }),

  http.get(`${API_BASE_URL}${weightsPath(POSTING)}`, ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const { postingId } = params;
    return isEvent(postingId) ? HttpResponse.json(loadState().rosters[postingId].weights) : notFound('posting');
  }),

  http.put(`${API_BASE_URL}${weightsPath(POSTING)}`, async ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const { postingId } = params;
    if (!isEvent(postingId)) return notFound('posting');
    const weights = WeightsSchema.safeParse(await request.json());
    if (!weights.success) return invalid('Each weight must be a whole number from 0 to 50.');

    const state = loadState();
    state.rosters[postingId].weights = weights.data;
    saveState(state);
    return HttpResponse.json(weights.data);
  }),

  http.get(`${API_BASE_URL}${leaderboardPath(POSTING)}`, ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const { postingId } = params;
    if (!isEvent(postingId)) return notFound('posting');
    const scoreAgainst = new URL(request.url).searchParams.get(SCORE_AGAINST_PARAM);
    if (scoreAgainst !== null && !isRole(scoreAgainst)) return notFound('role');
    return HttpResponse.json(toLeaderboard(loadState(), postingId, scoreAgainst));
  }),

  http.post(`${API_BASE_URL}${suggestedOffersPath(POSTING)}`, ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const { postingId } = params;
    if (!isEvent(postingId)) return notFound('posting');

    const state = loadState();
    const roster = state.rosters[postingId];
    const offers = [];
    for (const role of ROLE_IDS) {
      if (roster.assignments[role]) continue;
      // Re-ranked after each offer, so nobody is offered two shifts.
      const top = candidates(state, postingId, role)[0];
      if (!top) continue;
      const made = offer(state, postingId, role, top.person, TOP_REASON);
      roster.assignments[role] = made;
      offers.push(toOffer(role, made));
    }
    saveState(state);
    return HttpResponse.json({ offers });
  }),

  http.post(`${API_BASE_URL}${offersPath(POSTING)}`, async ({ request, params }) => {
    if (!isOrganiser(request)) return forbidden();
    const { postingId } = params;
    if (!isEvent(postingId)) return notFound('posting');
    const input = OfferInputSchema.safeParse(await request.json());
    if (!input.success) return invalid('Say which role to offer and to whom.');
    const { roleId, volunteerId } = input.data;
    if (!isRole(roleId) || !isPerson(volunteerId)) return notFound('role or volunteer');

    const state = loadState();
    const roster = state.rosters[postingId];
    const ranked = candidates(state, postingId, roleId);
    if (roster.assignments[roleId] || !ranked.some((candidate) => candidate.person === volunteerId)) {
      return conflict(`${PEOPLE[volunteerId].name} can no longer be offered ${ROLES[roleId].title}.`);
    }
    const why = ranked[0]?.person === volunteerId ? TOP_REASON : PICKED_REASON;
    const made = offer(state, postingId, roleId, volunteerId, why);
    roster.assignments[roleId] = made;
    saveState(state);
    return HttpResponse.json(toOffer(roleId, made), { status: 201 });
  }),
];
