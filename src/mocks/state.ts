import type { ShiftStatus } from '../api/schemas/participation';
import { pointsFor, type Recognition } from '../rules/points';
import { CRITERION_IDS, DEFAULT_WEIGHTS, type Weights } from '../rules/scoring';
import { SEED_GAMES, SEED_RECORDS } from './fixtures/history';
import { isPerson, type PersonId } from './fixtures/people';
import {
  EVENT_IDS,
  SEED_REQUESTS,
  isRole,
  isSlot,
  type EventId,
  type RoleId,
  type TaskRequest,
} from './fixtures/postings';

/** Bump the version when MockState changes shape, so stale saves are ignored rather than misread. */
const STATE_KEY = 'volunteer-passport:mock:v2';

export interface Assignment {
  person: PersonId;
  status: ShiftStatus;
  /** Why this person was offered the shift, including the match score. */
  reason: string;
  score: number;
  late: boolean;
}

interface Roster {
  requests: Partial<Record<PersonId, TaskRequest>>;
  assignments: Partial<Record<RoleId, Assignment>>;
  released: PersonId[];
  weights: Weights;
}

interface PassportRecord extends Recognition {
  person: PersonId;
  /** Set for shifts verified in this demo; null for seeded past events. */
  event: EventId | null;
  eventName: string;
  /** ISO date, or null when the event has not published one. */
  date: string | null;
  role: RoleId;
  hours: number;
  points: number;
}

interface BriefingResult {
  person: PersonId;
  event: EventId | null;
  eventName: string;
  role: RoleId;
  /** Scenarios answered correctly on the first try. */
  score: number;
}

/** Everything the mock API remembers. It stands in for the backend's database. */
export interface MockState {
  rosters: Record<EventId, Roster>;
  records: PassportRecord[];
  briefings: BriefingResult[];
}

function initialState(): MockState {
  const roster = (): Roster => ({
    requests: structuredClone(SEED_REQUESTS),
    assignments: {},
    released: [],
    weights: { ...DEFAULT_WEIGHTS },
  });
  return {
    rosters: {
      'ai-night': roster(),
      'skills-workshop': roster(),
      'sydney-festival': roster(),
      'vivid-sydney': roster(),
      city2surf: roster(),
    },
    records: SEED_RECORDS.map((record) => ({ ...record, event: null, points: pointsFor(record) })),
    briefings: SEED_GAMES.map((game) => ({ ...game, event: null })),
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Structural check for state loaded from localStorage. */
function isMockState(value: unknown): value is MockState {
  if (!isObject(value)) return false;
  const { rosters, records, briefings } = value;
  if (!isObject(rosters) || !Array.isArray(records) || !Array.isArray(briefings)) return false;
  if (!records.every((r) => isObject(r) && isPerson(r.person) && isRole(r.role) && typeof r.points === 'number'))
    return false;
  if (!briefings.every((b) => isObject(b) && isPerson(b.person) && isRole(b.role) && typeof b.score === 'number'))
    return false;
  return EVENT_IDS.every((event) => {
    const roster = rosters[event];
    if (!isObject(roster) || !isObject(roster.requests) || !isObject(roster.assignments)) return false;
    if (!Array.isArray(roster.released) || !roster.released.every(isPerson)) return false;
    const { weights } = roster;
    if (!isObject(weights) || !CRITERION_IDS.every((criterion) => typeof weights[criterion] === 'number')) return false;
    const requestsOk = Object.entries(roster.requests).every(
      ([p, r]) => isPerson(p) && isObject(r) && isRole(r.role) && Array.isArray(r.slots) && r.slots.every(isSlot),
    );
    const assignmentsOk = Object.entries(roster.assignments).every(
      ([role, a]) => isRole(role) && isObject(a) && isPerson(a.person) && typeof a.status === 'string',
    );
    return requestsOk && assignmentsOk;
  });
}

/** A fresh copy of the saved state, safe for a handler to change and pass to saveState. */
export function loadState(): MockState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    const saved: unknown = raw === null ? null : JSON.parse(raw);
    return isMockState(saved) ? saved : initialState();
  } catch {
    return initialState();
  }
}

export function saveState(state: MockState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the change is simply not kept.
  }
}

/** Back to the starting roster. */
export function resetState(): void {
  saveState(initialState());
}
