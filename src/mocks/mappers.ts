// Turns the mock's saved state into the shapes the API contract promises.

import type { Briefing } from '../api/schemas/briefing';
import type { EventMetrics } from '../api/schemas/eventMetrics';
import type { VolunteerMetrics } from '../api/schemas/metrics';
import type { Participation, Shift } from '../api/schemas/participation';
import type { Passport } from '../api/schemas/passport';
import type { NewPosting, Posting } from '../api/schemas/posting';
import type { LeaderboardRow, Roster } from '../api/schemas/selection';
import { BADGE_IDS, earnedBadges } from '../rules/badges';
import { TIERS, nextTierFor, tierFor } from '../rules/points';
import { BADGE_TEXT } from './fixtures/badges';
import { PEOPLE, PERSON_IDS, type PersonId } from './fixtures/people';
import {
  candidates,
  hasOpenSeat,
  ineligibleReason,
  metricsFor,
  rankApplicants,
  seatsFilled,
  shiftOf,
} from './selection';
import type { MockPosting, MockShift, MockState, MockTask } from './state';

const MINUTES_PER_HOUR = 60;
const HALF_HOURS_PER_HOUR = 2;

const minutesOf = (time: string): number => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * MINUTES_PER_HOUR + minutes;
};

/** The length of a shift that covers every slot, to the nearest half hour. */
const hoursBetween = (start: string, end: string): number =>
  Math.round(((minutesOf(end) - minutesOf(start)) / MINUTES_PER_HOUR) * HALF_HOURS_PER_HOUR) / HALF_HOURS_PER_HOUR;

/** Builds the stored posting from what the organiser entered. Setup and pack-down become slots only if given. */
export function toMockPosting(input: NewPosting): MockPosting {
  const { startTime, endTime, setupStartTime, packdownEndTime } = input;
  return {
    id: crypto.randomUUID(),
    eventName: input.eventName,
    host: input.host,
    date: input.date,
    listingUrl: null,
    meetTime: input.meetTime,
    hours: hoursBetween(setupStartTime ?? startTime, packdownEndTime ?? endTime),
    slots: [
      ...(setupStartTime
        ? [{ id: 'setup', label: 'Setup', startTime: setupStartTime, endTime: startTime, isMain: false }]
        : []),
      { id: 'main', label: 'Main event', startTime, endTime, isMain: true },
      ...(packdownEndTime
        ? [{ id: 'packdown', label: 'Pack-down', startTime: endTime, endTime: packdownEndTime, isMain: false }]
        : []),
    ],
    tasks: input.roles.flatMap((role) =>
      role.tasks.map((task) => ({
        id: crypto.randomUUID(),
        roleName: role.name,
        meetingPlace: role.meetingPlace,
        ...task,
        scenarios: [],
      })),
    ),
    weights: input.weights,
    prioritiseFirstTimers: input.prioritiseFirstTimers,
    mlaiMembersOnly: input.mlaiMembersOnly,
    applications: {},
    shifts: [],
    released: [],
  };
}

export function toPosting(state: MockState, posting: MockPosting, person: PersonId): Posting {
  const { id, eventName, host, date, listingUrl, meetTime, hours, slots, prioritiseFirstTimers, mlaiMembersOnly } =
    posting;
  return {
    id,
    eventName,
    host,
    date,
    listingUrl,
    meetTime,
    hours,
    slots,
    prioritiseFirstTimers,
    mlaiMembersOnly,
    tasks: posting.tasks.map((task) => ({
      id: task.id,
      roleName: task.roleName,
      title: task.title,
      summary: task.summary,
      skill: task.skill,
      gate: task.gate,
      duties: task.duties,
      meetingPlace: task.meetingPlace,
      seats: task.seats,
      seatsFilled: seatsFilled(posting, task),
      applicantCount: Object.values(posting.applications).filter((a) => a.taskId === task.id).length,
      ineligibleReason: ineligibleReason(state, posting, person, task),
    })),
  };
}

export function toShift(state: MockState, posting: MockPosting, shift: MockShift): Shift {
  const mine = (entry: { person: PersonId; postingId: string | null }) =>
    entry.person === shift.person && entry.postingId === posting.id;

  const briefing = state.briefings.find(mine);

  return {
    id: shift.id,
    taskId: shift.taskId,
    status: shift.status,
    offerReason: shift.reason,
    late: shift.late,
    briefing: briefing ? { score: briefing.score, outOf: briefing.outOf } : null,
    pointsAwarded: state.records.find(mine)?.points ?? null,
  };
}

/**
 * The briefing for a task, with a matching game built from the details every shift has: when to arrive, where to
 * meet and when the main event runs. Other roles' meeting places are added as cards that fit nowhere.
 */
export function toBriefing(posting: MockPosting, task: MockTask): Briefing {
  const main = posting.slots.find((slot) => slot.isMain);
  const questions = [
    { id: 'arrive', prompt: 'When should you arrive?', value: posting.meetTime, isTime: true },
    { id: 'place', prompt: 'Where do you meet?', value: task.meetingPlace, isTime: false },
    ...(main
      ? [
          { id: 'start', prompt: 'When does the main event start?', value: main.startTime, isTime: true },
          { id: 'end', prompt: 'When does the main event finish?', value: main.endTime, isTime: true },
        ]
      : []),
    // Two questions with the same answer would make two identical cards, so only the first is asked.
  ].filter((question, index, all) => all.findIndex((other) => other.value === question.value) === index);
  const otherPlaces = [...new Set(posting.tasks.map((t) => t.meetingPlace))].filter(
    (place) => place !== task.meetingPlace,
  );

  return {
    taskTitle: task.title,
    duties: task.duties,
    scenarios: task.scenarios,
    game: {
      slots: questions.map(({ id, prompt }) => ({ id, prompt, answer: id })),
      // Sorted by what they say, so the cards are not handed over in the order of the questions.
      cards: [
        ...questions.map(({ id, value, isTime }) => ({ id, value, isTime })),
        ...otherPlaces.map((place, index) => ({ id: `other-place-${index}`, value: place, isTime: false })),
      ].sort((a, b) => a.value.localeCompare(b.value)),
    },
  };
}

export function toParticipation(state: MockState, posting: MockPosting, person: PersonId): Participation {
  const shift = shiftOf(posting, person);
  return {
    application: posting.applications[person] ?? null,
    shift: shift ? toShift(state, posting, shift) : null,
    released: posting.released.includes(person),
  };
}

export function toVolunteerMetrics(state: MockState, person: PersonId): VolunteerMetrics {
  const { events, showUp, punctuality } = metricsFor(state, person);
  return { events, showUp, punctuality };
}

export function toRoster(state: MockState, posting: MockPosting): Roster {
  return {
    postingId: posting.id,
    eventName: posting.eventName,
    date: posting.date,
    applicantCount: Object.keys(posting.applications).length,
    prioritiseFirstTimers: posting.prioritiseFirstTimers,
    mlaiMembersOnly: posting.mlaiMembersOnly,
    tasks: posting.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      gate: task.gate,
      seats: task.seats,
      shifts: posting.shifts
        .filter((shift) => shift.taskId === task.id)
        .map((shift) => ({
          id: shift.id,
          volunteerName: PEOPLE[shift.person].name,
          status: shift.status,
          offerReason: shift.reason,
          late: shift.late,
        })),
      candidates: hasOpenSeat(posting, task)
        ? candidates(state, posting, task).map(({ person, total }) => ({
            volunteerId: person,
            name: PEOPLE[person].name,
            total,
          }))
        : [],
    })),
  };
}

const CONFIRMED_OR_LATER = ['confirmed', 'checked-in', 'verified'];
const CHECKED_IN_OR_LATER = ['checked-in', 'verified'];

export function toEventMetrics(state: MockState, posting: MockPosting): EventMetrics {
  const volunteers = posting.tasks.flatMap((task) =>
    posting.shifts
      .filter((shift) => shift.taskId === task.id)
      .map((shift) => {
        const mine = (entry: { person: PersonId; postingId: string | null }) =>
          entry.person === shift.person && entry.postingId === posting.id;
        const briefing = state.briefings.find(mine);
        const record = state.records.find(mine);
        return {
          volunteerId: shift.person,
          name: PEOPLE[shift.person].name,
          taskTitle: task.title,
          status: shift.status,
          late: shift.late,
          briefing: briefing ? { score: briefing.score, outOf: briefing.outOf } : null,
          verified: record
            ? {
                hours: record.hours,
                points: record.points,
                onTime: record.onTime,
                mentored: record.mentored,
                feedback: record.feedback,
              }
            : null,
        };
      }),
  );
  const countIn = (statuses: string[]) => volunteers.filter((v) => statuses.includes(v.status)).length;

  return {
    applicants: Object.keys(posting.applications).length,
    seats: posting.tasks.reduce((sum, task) => sum + task.seats, 0),
    seatsFilled: volunteers.length,
    confirmed: countIn(CONFIRMED_OR_LATER),
    checkedIn: countIn(CHECKED_IN_OR_LATER),
    verified: countIn(['verified']),
    hours: volunteers.reduce((sum, v) => sum + (v.verified?.hours ?? 0), 0),
    points: volunteers.reduce((sum, v) => sum + (v.verified?.points ?? 0), 0),
    volunteers,
    released: posting.released.map((person) => PEOPLE[person].name),
  };
}

function toStanding(
  state: MockState,
  posting: MockPosting,
  person: PersonId,
  task: MockTask,
): LeaderboardRow['standing'] {
  const shift = shiftOf(posting, person);
  if (shift) {
    const held = posting.tasks.find((t) => t.id === shift.taskId);
    return { kind: 'has-shift', taskTitle: held?.title ?? '', status: shift.status };
  }
  if (posting.released.includes(person)) return { kind: 'released' };
  const reason = ineligibleReason(state, posting, person, task);
  if (reason) return { kind: 'ineligible', reason };
  return hasOpenSeat(posting, task) ? { kind: 'can-offer' } : { kind: 'task-filled' };
}

export function toLeaderboard(state: MockState, posting: MockPosting, scoreAgainst: MockTask | null): LeaderboardRow[] {
  return rankApplicants(state, posting, scoreAgainst).map(
    ({ rank, person, task, chosen, application, total, prioritised, scores }) => {
      const { events, hours, committed, attended, released, noShows, showUp, punctuality, briefingAverage } =
        metricsFor(state, person);
      return {
        rank,
        volunteerId: person,
        name: PEOPLE[person].name,
        daysWaiting: PEOPLE[person].daysWaiting,
        prioritised,
        scoredTask: { id: task.id, title: task.title },
        chosenTask: { id: chosen.id, title: chosen.title },
        slotLabels: posting.slots.filter((slot) => application.slotIds.includes(slot.id)).map((slot) => slot.label),
        total,
        scores,
        metrics: {
          events,
          hours,
          committed,
          attended,
          released,
          noShows,
          showUp,
          punctuality,
          briefingAverage,
        },
        standing: toStanding(state, posting, person, task),
      };
    },
  );
}

const pointsOf = (state: MockState, person: PersonId): number =>
  state.records.filter((r) => r.person === person).reduce((sum, r) => sum + r.points, 0);

export function toPassport(state: MockState, person: PersonId): Passport {
  const records = state.records.filter((r) => r.person === person);
  const briefings = state.briefings.filter((b) => b.person === person);
  const points = pointsOf(state, person);
  const earned = earnedBadges({
    shifts: records,
    briefings: briefings.map(({ score, outOf }) => ({ score, outOf })),
  });
  const verifiedSkills = new Set(records.map((r) => r.skill));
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
    records: records.map(({ eventName, date, taskTitle, hours, points: awarded, onTime, mentored, feedback }) => ({
      eventName,
      date,
      taskTitle,
      hours,
      points: awarded,
      onTime,
      mentored,
      feedback,
    })),
    briefings: briefings.map(({ eventName, taskTitle, score, outOf }) => ({ eventName, taskTitle, score, outOf })),
  };
}

/** Everyone, by points. Ties break by name. */
export function toStandings(state: MockState) {
  return PERSON_IDS.map((person) => {
    const points = pointsOf(state, person);
    return { volunteerId: person, name: PEOPLE[person].name, points, tier: tierFor(points)?.name ?? null };
  }).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
}
