import type { VolunteerMetrics } from '../api/schemas/metrics';
import type { Participation, Shift } from '../api/schemas/participation';
import type { Posting } from '../api/schemas/posting';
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
  type PersonId,
  type RoleId,
} from '../lib/data';
import { assignmentOf, ineligibleReason, metrics, type AppState, type Assignment } from '../lib/logic';

const SHIFT_ID_SEPARATOR = '~';

/** One role has one place per event in the saved roster, so the pair identifies a shift. */
const shiftIdFor = (event: EventId, role: RoleId): string => `${event}${SHIFT_ID_SEPARATOR}${role}`;

export function parseShiftId(shiftId: unknown): { event: EventId; role: RoleId } | null {
  if (typeof shiftId !== 'string') return null;
  const [event, role] = shiftId.split(SHIFT_ID_SEPARATOR);
  return isEvent(event) && isRole(role) ? { event, role } : null;
}

export function toPosting(state: AppState, event: EventId, person: PersonId): Posting {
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

export function toShift(state: AppState, event: EventId, role: RoleId, assignment: Assignment): Shift {
  const { person } = assignment;
  const record = state.records.find((r) => r.person === person && r.event === event);
  const game = state.games.find((g) => g.person === person && g.event === event);

  return {
    id: shiftIdFor(event, role),
    roleId: role,
    status: assignment.status,
    offerReason: assignment.reason,
    late: assignment.late,
    briefingScore: game?.score ?? null,
    pointsAwarded: record?.points ?? null,
  };
}

export function toParticipation(state: AppState, event: EventId, person: PersonId): Participation {
  const roster = state.rosters[event];
  const request = roster.requests[person];
  const mine = assignmentOf(state, event, person);

  return {
    application: request ? { roleId: request.role, slotIds: request.slots } : null,
    shift: mine ? toShift(state, event, mine.role, mine.assignment) : null,
    released: roster.released.includes(person),
  };
}

export function toVolunteerMetrics(state: AppState, person: PersonId): VolunteerMetrics {
  const { events, showUp, punctuality } = metrics(state, person);
  return { events, showUp, punctuality };
}
