// The AppState shape and pure functions over it: state in, answers out. Nothing here mutates.

import {
  BADGES,
  CRITERION_IDS,
  DEFAULT_WEIGHTS,
  EVENT_IDS,
  EVENTS,
  PEOPLE,
  PERSON_IDS,
  ROLE_IDS,
  ROLES,
  SEED_GAMES,
  SEED_RECORDS,
  SEED_REQUESTS,
  SLOT_IDS,
  TIERS,
  isPerson,
  isRole,
  isSlot,
  pointsFor,
  type BadgeId,
  type CriterionId,
  type EventId,
  type PersonId,
  type RoleId,
  type SlotId,
  type TaskRequest,
} from './data';

// ---------- State ----------

export type ShiftStatus = 'offered' | 'confirmed' | 'checked-in' | 'verified';

export interface Assignment {
  person: PersonId;
  status: ShiftStatus;
  /** Why this person was offered the shift, including the match score. */
  reason: string;
  score: number;
  late: boolean;
}

export interface Roster {
  requests: Partial<Record<PersonId, TaskRequest>>;
  assignments: Partial<Record<RoleId, Assignment>>;
  released: PersonId[];
}

export interface PassportRecord {
  person: PersonId;
  /** Set for shifts verified in this demo; null for seeded past events. */
  event: EventId | null;
  eventName: string;
  date: string;
  role: RoleId;
  hours: number;
  points: number;
  onTime: boolean;
  mentored: boolean;
  feedback: boolean;
}

export interface GameResult {
  person: PersonId;
  event: EventId | null;
  eventName: string;
  role: RoleId;
  /** Scenarios answered correctly on the first try, out of 3. */
  score: number;
}

export interface AppState {
  rosters: Record<EventId, Roster>;
  records: PassportRecord[];
  games: GameResult[];
  weights: Record<CriterionId, number>;
}

export function initialState(): AppState {
  const roster = (): Roster => ({ requests: structuredClone(SEED_REQUESTS), assignments: {}, released: [] });
  return {
    rosters: {
      'ai-night': roster(),
      'skills-workshop': roster(),
      'sydney-festival': roster(),
      'vivid-sydney': roster(),
      city2surf: roster(),
    },
    records: SEED_RECORDS.map((r) => ({ ...r, event: null, points: pointsFor(r) })),
    games: SEED_GAMES.map((g) => ({ ...g, event: null })),
    weights: { ...DEFAULT_WEIGHTS },
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Structural check for state loaded from localStorage. */
export function isAppState(value: unknown): value is AppState {
  if (!isObject(value)) return false;
  const { rosters, records, games, weights } = value;
  if (!isObject(rosters) || !Array.isArray(records) || !Array.isArray(games) || !isObject(weights)) return false;
  if (!CRITERION_IDS.every((c) => typeof weights[c] === 'number')) return false;
  if (!records.every((r) => isObject(r) && isPerson(r.person) && isRole(r.role) && typeof r.points === 'number')) return false;
  if (!games.every((g) => isObject(g) && isPerson(g.person) && isRole(g.role) && typeof g.score === 'number')) return false;
  return EVENT_IDS.every((e) => {
    const roster = rosters[e];
    if (!isObject(roster) || !isObject(roster.requests) || !isObject(roster.assignments)) return false;
    if (!Array.isArray(roster.released) || !roster.released.every(isPerson)) return false;
    const requestsOk = Object.entries(roster.requests).every(
      ([p, r]) => isPerson(p) && isObject(r) && isRole(r.role) && Array.isArray(r.slots) && r.slots.every(isSlot),
    );
    const assignmentsOk = Object.entries(roster.assignments).every(
      ([role, a]) => isRole(role) && isObject(a) && isPerson(a.person) && typeof a.status === 'string',
    );
    return requestsOk && assignmentsOk;
  });
}

// ---------- Labels ----------

export type Tone = 'neutral' | 'success' | 'pending' | 'accent' | 'danger';

export const STATUS: Record<ShiftStatus, { label: string; tone: Tone }> = {
  offered: { label: 'Offered', tone: 'pending' },
  confirmed: { label: 'Confirmed', tone: 'success' },
  'checked-in': { label: 'Checked in', tone: 'success' },
  verified: { label: 'Verified', tone: 'success' },
};

export const percent = (ratio: number | null): string => (ratio === null ? '–' : `${Math.round(ratio * 100)}%`);

// ---------- Metrics ----------

export interface Metrics {
  events: number;
  hours: number;
  committed: number;
  attended: number;
  onTime: number;
  released: number;
  noShows: number;
  /** null when there is no history to divide by. */
  showUp: number | null;
  punctuality: number | null;
  gameAvg: number | null;
}

/** Seeded track plus what has happened in this demo: verified shifts and released spots. */
export function metrics(state: AppState, person: PersonId): Metrics {
  const { track } = PEOPLE[person];
  const mine = state.records.filter((r) => r.person === person);
  const live = mine.filter((r) => r.event !== null);
  const liveReleases = EVENT_IDS.filter((e) => state.rosters[e].released.includes(person)).length;
  const games = state.games.filter((g) => g.person === person);

  const attended = track.attended + live.length;
  const onTime = track.onTime + live.filter((r) => r.onTime).length;
  const released = track.released + liveReleases;
  const committed = track.committed + live.length + liveReleases;

  return {
    events: attended,
    hours: mine.reduce((sum, r) => sum + r.hours, 0),
    committed,
    attended,
    onTime,
    released,
    noShows: Math.max(0, committed - attended - released),
    showUp: committed ? attended / committed : null,
    punctuality: attended ? onTime / attended : null,
    gameAvg: games.length ? games.reduce((sum, g) => sum + g.score, 0) / games.length : null,
  };
}

// ---------- Eligibility (a gate, not a score) ----------

/** Returns the reason a person cannot take a role, or null if they can. */
export function ineligibleReason(state: AppState, person: PersonId, role: RoleId): string | null {
  if (role === 'lead' && !PEOPLE[person].leadExperience) return 'Needs lead experience';
  if (role === 'buddy' && metrics(state, person).events > 0) return 'Newcomer place';
  return null;
}

export function assignmentOf(
  state: AppState,
  event: EventId,
  person: PersonId,
): { role: RoleId; assignment: Assignment } | null {
  for (const role of ROLE_IDS) {
    const assignment = state.rosters[event].assignments[role];
    if (assignment?.person === person) return { role, assignment };
  }
  return null;
}

// ---------- Scoring ----------

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/** Each criterion scored 0–1 for one applicant and one task. */
export function criterionScores(
  state: AppState,
  event: EventId,
  person: PersonId,
  role: RoleId,
): Record<CriterionId, number> {
  const m = metrics(state, person);
  const request = state.rosters[event].requests[person];
  const who = PEOPLE[person];

  const reliability =
    m.committed === 0
      ? 0.6
      : 0.65 * (m.showUp ?? 0) + 0.25 * (m.punctuality ?? 0) + 0.1 * (1 - m.released / m.committed);

  const chose = request?.role === role ? 0.6 : request && ROLES[request.role].group === ROLES[role].group ? 0.3 : 0;
  const fit = chose + (who.skills.includes(ROLES[role].skill) ? 0.4 : 0);

  const slots = request?.slots ?? [];
  const availability = (slots.length / SLOT_IDS.length) * (slots.includes('main') ? 1 : 0.5);

  return {
    reliability: clamp01(reliability),
    experience: clamp01(m.events / 5),
    fit: clamp01(fit),
    availability: clamp01(availability),
    briefing: m.gameAvg === null ? 0.5 : clamp01(m.gameAvg / 3),
    fairness: clamp01(who.daysWaiting / 30),
  };
}

export interface Match {
  /** 0–100, rounded. */
  total: number;
  scores: Record<CriterionId, number>;
}

export function matchScore(state: AppState, event: EventId, person: PersonId, role: RoleId): Match {
  const scores = criterionScores(state, event, person, role);
  let weighted = 0;
  let weights = 0;
  for (const c of CRITERION_IDS) {
    weighted += scores[c] * state.weights[c];
    weights += state.weights[c];
  }
  return { scores, total: weights > 0 ? Math.round((weighted / weights) * 100) : 0 };
}

/** Higher score first; ties break by days waiting, then by name. */
const byRank = (a: { person: PersonId; total: number }, b: { person: PersonId; total: number }): number =>
  b.total - a.total ||
  PEOPLE[b.person].daysWaiting - PEOPLE[a.person].daysWaiting ||
  PEOPLE[a.person].name.localeCompare(PEOPLE[b.person].name);

// ---------- Leaderboard ----------

export type LeaderboardFilter = 'chosen' | RoleId;

export type RowAction = { kind: 'offer' } | { kind: 'status'; label: string; tone: Tone };

export interface LeaderboardRow {
  rank: number;
  person: PersonId;
  /** The task this row is scored against. */
  role: RoleId;
  chosen: RoleId;
  slots: SlotId[];
  total: number;
  scores: Record<CriterionId, number>;
  metrics: Metrics;
  action: RowAction;
}

export function leaderboard(state: AppState, event: EventId, filter: LeaderboardFilter): LeaderboardRow[] {
  const roster = state.rosters[event];
  const rows = PERSON_IDS.flatMap((person) => {
    const request = roster.requests[person];
    if (!request) return [];
    const role = filter === 'chosen' ? request.role : filter;
    return [
      {
        person,
        role,
        chosen: request.role,
        slots: request.slots,
        ...matchScore(state, event, person, role),
        metrics: metrics(state, person),
        action: rowAction(state, event, person, role),
      },
    ];
  });
  return rows.sort(byRank).map((row, i) => ({ ...row, rank: i + 1 }));
}

function rowAction(state: AppState, event: EventId, person: PersonId, role: RoleId): RowAction {
  const roster = state.rosters[event];
  const mine = assignmentOf(state, event, person);
  if (mine) {
    const status = STATUS[mine.assignment.status];
    return { kind: 'status', label: `${ROLES[mine.role].title} · ${status.label}`, tone: status.tone };
  }
  if (roster.released.includes(person)) return { kind: 'status', label: 'Released', tone: 'danger' };
  const reason = ineligibleReason(state, person, role);
  if (reason) return { kind: 'status', label: reason, tone: 'neutral' };
  if (roster.assignments[role]) return { kind: 'status', label: 'Task filled', tone: 'neutral' };
  return { kind: 'offer' };
}

// ---------- Allocation ----------

export interface Candidate {
  person: PersonId;
  total: number;
}

/** Applicants who could be offered this role right now, best match first. */
export function candidates(state: AppState, event: EventId, role: RoleId): Candidate[] {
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
export function offer(state: AppState, event: EventId, role: RoleId, person: PersonId, why: string): Assignment {
  const { total } = matchScore(state, event, person, role);
  return { person, status: 'offered', reason: `${why} · ${total}/100 match`, score: total, late: false };
}

// ---------- Passport profile ----------

export interface Profile {
  person: PersonId;
  records: PassportRecord[];
  games: GameResult[];
  points: number;
  hours: number;
  tier: string | null;
  next: { name: string; at: number } | null;
  badges: { id: BadgeId; name: string; how: string; earned: boolean }[];
  skills: { name: string; verified: boolean }[];
}

export function profile(state: AppState, person: PersonId): Profile {
  const records = state.records.filter((r) => r.person === person);
  const games = state.games.filter((g) => g.person === person);
  const points = records.reduce((sum, r) => sum + r.points, 0);

  const earned: Record<BadgeId, boolean> = {
    'first-shift': records.length >= 1,
    'on-the-dot': records.filter((r) => r.onTime).length >= 2,
    'newcomer-ally': records.some((r) => r.mentored),
    'briefing-ace': games.some((g) => g.score === 3),
  };

  const verified = new Set(records.map((r) => ROLES[r.role].skill));
  const names = [...new Set([...verified, ...PEOPLE[person].skills])];

  return {
    person,
    records,
    games,
    points,
    hours: records.reduce((sum, r) => sum + r.hours, 0),
    tier: TIERS.findLast((t) => points >= t.at)?.name ?? null,
    next: TIERS.find((t) => points < t.at) ?? null,
    badges: BADGES.map((b) => ({ ...b, earned: earned[b.id] })),
    skills: names.map((name) => ({ name, verified: verified.has(name) })),
  };
}

/** Everyone, by points. Ties break by name. */
export function standings(state: AppState): { person: PersonId; points: number; tier: string | null }[] {
  return PERSON_IDS.map((person) => {
    const p = profile(state, person);
    return { person, points: p.points, tier: p.tier };
  }).sort((a, b) => b.points - a.points || PEOPLE[a.person].name.localeCompare(PEOPLE[b.person].name));
}

// ---------- Shareable snapshot (read-only, carried in the URL) ----------

export interface Snapshot {
  v: 1;
  name: string;
  memberNo: string;
  tier: string | null;
  points: number;
  hours: number;
  issued: string;
  badges: string[];
  skills: string[];
  shifts: { event: string; date: string; role: string; points: number }[];
}

export function snapshot(state: AppState, person: PersonId, issued: string): Snapshot {
  const p = profile(state, person);
  return {
    v: 1,
    name: PEOPLE[person].name,
    memberNo: PEOPLE[person].memberNo,
    tier: p.tier,
    points: p.points,
    hours: p.hours,
    issued,
    badges: p.badges.filter((b) => b.earned).map((b) => b.name),
    skills: p.skills.filter((s) => s.verified).map((s) => s.name),
    shifts: p.records.map((r) => ({ event: r.eventName, date: r.date, role: ROLES[r.role].title, points: r.points })),
  };
}

export function encodeSnapshot(s: Snapshot): string {
  const bytes = new TextEncoder().encode(JSON.stringify(s));
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

/** Decodes and validates a snapshot from a link. Anything malformed gives null. */
export function decodeSnapshot(code: string): Snapshot | null {
  try {
    const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
    const v: unknown = JSON.parse(json);
    if (!isObject(v) || v.v !== 1) return null;
    const { name, memberNo, tier, points, hours, issued, badges, skills, shifts } = v;
    if (typeof name !== 'string' || typeof memberNo !== 'string' || typeof issued !== 'string') return null;
    if (typeof points !== 'number' || typeof hours !== 'number') return null;
    if (tier !== null && typeof tier !== 'string') return null;
    if (!isStrings(badges) || !isStrings(skills) || !Array.isArray(shifts)) return null;
    const clean: Snapshot['shifts'] = [];
    for (const s of shifts) {
      if (!isObject(s)) return null;
      const { event, date, role, points: pts } = s;
      if (typeof event !== 'string' || typeof date !== 'string' || typeof role !== 'string' || typeof pts !== 'number') {
        return null;
      }
      clean.push({ event, date, role, points: pts });
    }
    return { v: 1, name, memberNo, tier, points, hours, issued, badges, skills, shifts: clean };
  } catch {
    return null;
  }
}

export const eventName = (event: EventId): string => EVENTS[event].name;
