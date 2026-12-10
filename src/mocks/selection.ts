// Read-only questions about who can be offered what. State in, answers out: nothing here changes the state.

import { ineligibleReason as gateReason } from '../rules/eligibility';
import { metrics as summarise, type Metrics } from '../rules/metrics';
import { compareRank } from '../rules/ranking';
import { criterionScores, matchTotal, type CriterionScores, type Preference } from '../rules/scoring';
import { PEOPLE, PERSON_IDS, type PersonId } from './fixtures/people';
import { EVENT_IDS, ROLE_IDS, ROLES, SLOT_IDS, type EventId, type RoleId, type TaskRequest } from './fixtures/postings';
import type { Assignment, MockState } from './state';

/** Seeded track plus what has happened in this demo: verified shifts and released spots. */
export function metricsFor(state: MockState, person: PersonId): Metrics {
  const { track } = PEOPLE[person];
  const mine = state.records.filter((r) => r.person === person);
  const live = mine.filter((r) => r.event !== null);
  const liveReleases = EVENT_IDS.filter((e) => state.rosters[e].released.includes(person)).length;

  return summarise({
    committed: track.committed + live.length + liveReleases,
    attended: track.attended + live.length,
    onTime: track.onTime + live.filter((r) => r.onTime).length,
    released: track.released + liveReleases,
    hours: mine.reduce((sum, r) => sum + r.hours, 0),
    briefingScores: state.briefings.filter((b) => b.person === person).map((b) => b.score),
  });
}

/** Returns the reason a person cannot take a role, or null if they can. */
export function ineligibleReason(state: MockState, person: PersonId, role: RoleId): string | null {
  return gateReason(ROLES[role].gate, {
    leadExperience: PEOPLE[person].leadExperience,
    events: metricsFor(state, person).events,
  });
}

export function assignmentOf(
  state: MockState,
  event: EventId,
  person: PersonId,
): { role: RoleId; assignment: Assignment } | null {
  for (const role of ROLE_IDS) {
    const assignment = state.rosters[event].assignments[role];
    if (assignment?.person === person) return { role, assignment };
  }
  return null;
}

function preference(chosen: RoleId | undefined, role: RoleId): Preference {
  if (chosen === role) return 'this-task';
  return chosen && ROLES[chosen].group === ROLES[role].group ? 'same-group' : 'other';
}

function matchScore(
  state: MockState,
  event: EventId,
  person: PersonId,
  role: RoleId,
): { total: number; scores: CriterionScores } {
  const roster = state.rosters[event];
  const request = roster.requests[person];
  const slots = request?.slots ?? [];
  const scores = criterionScores({
    metrics: metricsFor(state, person),
    preference: preference(request?.role, role),
    hasSkill: PEOPLE[person].skills.includes(ROLES[role].skill),
    windowsCovered: slots.length,
    windowsTotal: SLOT_IDS.length,
    coversMainWindow: slots.includes('main'),
    daysWaiting: PEOPLE[person].daysWaiting,
  });
  return { scores, total: matchTotal(scores, roster.weights) };
}

const rankKey = ({ person, total }: { person: PersonId; total: number }) => ({
  total,
  daysWaiting: PEOPLE[person].daysWaiting,
  name: PEOPLE[person].name,
});

const byRank = (a: { person: PersonId; total: number }, b: { person: PersonId; total: number }): number =>
  compareRank(rankKey(a), rankKey(b));

export interface Candidate {
  person: PersonId;
  total: number;
}

/** Applicants who could be offered this role right now, best match first. */
export function candidates(state: MockState, event: EventId, role: RoleId): Candidate[] {
  const roster = state.rosters[event];
  return PERSON_IDS.filter(
    (person) =>
      roster.requests[person] !== undefined &&
      !roster.released.includes(person) &&
      assignmentOf(state, event, person) === null &&
      ineligibleReason(state, person, role) === null,
  )
    .map((person) => ({ person, total: matchScore(state, event, person, role).total }))
    .sort(byRank);
}

/** Builds the offer for a person, stamping the reason with their current match score. */
export function offer(state: MockState, event: EventId, role: RoleId, person: PersonId, why: string): Assignment {
  const { total } = matchScore(state, event, person, role);
  return { person, status: 'offered', reason: `${why} · ${total}/100 match`, score: total, late: false };
}

export interface RankedApplicant {
  rank: number;
  person: PersonId;
  /** The role this row is scored against: the one asked for, or the applicant's own choice. */
  role: RoleId;
  request: TaskRequest;
  total: number;
  scores: CriterionScores;
}

/** Every applicant for an event, best match first. Pass a role to score everyone against it. */
export function rankApplicants(state: MockState, event: EventId, scoreAgainst: RoleId | null): RankedApplicant[] {
  const roster = state.rosters[event];
  return PERSON_IDS.flatMap((person) => {
    const request = roster.requests[person];
    if (!request) return [];
    const role = scoreAgainst ?? request.role;
    return [{ person, role, request, ...matchScore(state, event, person, role) }];
  })
    .sort(byRank)
    .map((row, index) => ({ ...row, rank: index + 1 }));
}
