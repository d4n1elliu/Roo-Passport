// Turns the mock's saved state into the shapes the API contract promises.

import type { VolunteerMetrics } from '../api/schemas/metrics';
import type { Participation, Shift } from '../api/schemas/participation';
import type { Passport } from '../api/schemas/passport';
import type { Posting } from '../api/schemas/posting';
import type { LeaderboardRow, Roster } from '../api/schemas/selection';
import { BADGE_IDS, earnedBadges } from '../rules/badges';
import { TIERS, nextTierFor, tierFor } from '../rules/points';
import { BADGE_TEXT } from './fixtures/badges';
import { PEOPLE, PERSON_IDS, type PersonId } from './fixtures/people';
import {
  EVENTS,
  ROLE_IDS,
  ROLES,
  SLOT_IDS,
  SLOTS,
  isEvent,
  isRole,
  meetingPlace,
  type EventId,
  type RoleId,
} from './fixtures/postings';
import { SCENARIOS } from './fixtures/scenarios';
import { assignmentOf, candidates, ineligibleReason, metricsFor, rankApplicants } from './selection';
import type { Assignment, MockState } from './state';

const SHIFT_ID_SEPARATOR = '~';

/** One role has one place per event in the saved roster, so the pair identifies a shift. */
const shiftIdFor = (event: EventId, role: RoleId): string => `${event}${SHIFT_ID_SEPARATOR}${role}`;

export function parseShiftId(shiftId: unknown): { event: EventId; role: RoleId } | null {
  if (typeof shiftId !== 'string') return null;
  const [event, role] = shiftId.split(SHIFT_ID_SEPARATOR);
  return isEvent(event) && isRole(role) ? { event, role } : null;
}

export function toPosting(state: MockState, event: EventId, person: PersonId): Posting {
  const info = EVENTS[event];
  const roster = state.rosters[event];

  return {
    id: event,
    eventName: info.name,
    host: info.host,
    date: info.date,
    listingUrl: info.listingUrl ?? null,
    meetTime: info.meetTime,
    hours: info.hours,
    slots: SLOT_IDS.map((id) => ({ id, label: SLOTS[id].label, ...info.slots[id], isMain: id === 'main' })),
    roles: ROLE_IDS.map((id) => {
      const { title, group, summary, skill, requirement, duties } = ROLES[id];
      return {
        id,
        title,
        group,
        summary,
        skill,
        requirement,
        duties,
        meetingPlace: meetingPlace(info, ROLES[id]),
        filled: roster.assignments[id] !== undefined,
        applicantCount: Object.values(roster.requests).filter((request) => request.role === id).length,
        ineligibleReason: ineligibleReason(state, person, id),
      };
    }),
  };
}

export function toShift(state: MockState, event: EventId, role: RoleId, assignment: Assignment): Shift {
  const { person } = assignment;
  const record = state.records.find((r) => r.person === person && r.event === event);
  const briefing = state.briefings.find((b) => b.person === person && b.event === event);

  return {
    id: shiftIdFor(event, role),
    roleId: role,
    status: assignment.status,
    offerReason: assignment.reason,
    late: assignment.late,
    briefingScore: briefing?.score ?? null,
    pointsAwarded: record?.points ?? null,
  };
}

export function toParticipation(state: MockState, event: EventId, person: PersonId): Participation {
  const roster = state.rosters[event];
  const request = roster.requests[person];
  const mine = assignmentOf(state, event, person);

  return {
    application: request ? { roleId: request.role, slotIds: request.slots } : null,
    shift: mine ? toShift(state, event, mine.role, mine.assignment) : null,
    released: roster.released.includes(person),
  };
}

export function toVolunteerMetrics(state: MockState, person: PersonId): VolunteerMetrics {
  const { events, showUp, punctuality } = metricsFor(state, person);
  return { events, showUp, punctuality };
}

export function toRoster(state: MockState, event: EventId): Roster {
  const info = EVENTS[event];
  const roster = state.rosters[event];

  return {
    postingId: event,
    eventName: info.name,
    date: info.date,
    applicantCount: Object.keys(roster.requests).length,
    roles: ROLE_IDS.map((id) => {
      const assignment = roster.assignments[id];
      return {
        id,
        title: ROLES[id].title,
        requirement: ROLES[id].requirement,
        shift: assignment
          ? {
              id: shiftIdFor(event, id),
              volunteerName: PEOPLE[assignment.person].name,
              status: assignment.status,
              offerReason: assignment.reason,
              late: assignment.late,
            }
          : null,
        candidates: assignment
          ? []
          : candidates(state, event, id).map(({ person, total }) => ({
              volunteerId: person,
              name: PEOPLE[person].name,
              total,
            })),
      };
    }),
  };
}

function toStanding(state: MockState, event: EventId, person: PersonId, role: RoleId): LeaderboardRow['standing'] {
  const roster = state.rosters[event];
  const mine = assignmentOf(state, event, person);
  if (mine) return { kind: 'has-shift', roleTitle: ROLES[mine.role].title, status: mine.assignment.status };
  if (roster.released.includes(person)) return { kind: 'released' };
  const reason = ineligibleReason(state, person, role);
  if (reason) return { kind: 'ineligible', reason };
  return roster.assignments[role] ? { kind: 'role-filled' } : { kind: 'can-offer' };
}

export function toLeaderboard(state: MockState, event: EventId, scoreAgainst: RoleId | null): LeaderboardRow[] {
  return rankApplicants(state, event, scoreAgainst).map(({ rank, person, role, request, total, scores }) => {
    const { events, hours, committed, attended, released, noShows, showUp, punctuality, gameAvg } = metricsFor(
      state,
      person,
    );
    return {
      rank,
      volunteerId: person,
      name: PEOPLE[person].name,
      daysWaiting: PEOPLE[person].daysWaiting,
      scoredRole: { id: role, title: ROLES[role].title },
      chosenRole: { id: request.role, title: ROLES[request.role].title },
      slotLabels: request.slots.map((slot) => SLOTS[slot].label),
      total,
      scores,
      metrics: { events, hours, committed, attended, released, noShows, showUp, punctuality, briefingAverage: gameAvg },
      standing: toStanding(state, event, person, role),
    };
  });
}

const pointsOf = (state: MockState, person: PersonId): number =>
  state.records.filter((r) => r.person === person).reduce((sum, r) => sum + r.points, 0);

export function toPassport(state: MockState, person: PersonId): Passport {
  const records = state.records.filter((r) => r.person === person);
  const briefings = state.briefings.filter((b) => b.person === person);
  const points = pointsOf(state, person);
  const earned = earnedBadges({
    shifts: records,
    briefingScores: briefings.map((b) => b.score),
    briefingMax: SCENARIOS.lead.length,
  });
  const verifiedSkills = new Set(records.map((r) => ROLES[r.role].skill));
  const skillNames = [...new Set([...verifiedSkills, ...PEOPLE[person].skills])];

  return {
    name: PEOPLE[person].name,
    memberNo: PEOPLE[person].memberNo,
    points,
    hours: records.reduce((sum, r) => sum + r.hours, 0),
    tier: tierFor(points)?.name ?? null,
    nextTier: nextTierFor(points),
    tiers: [...TIERS],
    badges: BADGE_IDS.map((id) => ({ id, ...BADGE_TEXT[id], earned: earned[id] })),
    skills: skillNames.map((name) => ({ name, verified: verifiedSkills.has(name) })),
    records: records.map(({ eventName, date, role, hours, points: awarded, onTime, mentored, feedback }) => ({
      eventName,
      date,
      roleTitle: ROLES[role].title,
      hours,
      points: awarded,
      onTime,
      mentored,
      feedback,
    })),
    briefings: briefings.map(({ eventName, role, score }) => ({
      eventName,
      roleTitle: ROLES[role].title,
      score,
      outOf: SCENARIOS[role].length,
    })),
  };
}

/** Everyone, by points. Ties break by name. */
export function toStandings(state: MockState) {
  return PERSON_IDS.map((person) => {
    const points = pointsOf(state, person);
    return { volunteerId: person, name: PEOPLE[person].name, points, tier: tierFor(points)?.name ?? null };
  }).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
}
