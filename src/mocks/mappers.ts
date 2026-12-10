import type { Briefing, RelayRound } from '../api/schemas/briefing';
import type { EventMetrics } from '../api/schemas/eventMetrics';
import type { IntakePreview } from '../api/schemas/intake';
import type { VolunteerMetrics } from '../api/schemas/metrics';
import type { Mission, MissionStampResult } from '../api/schemas/mission';
import type { Participation, Shift } from '../api/schemas/participation';
import type { Passport } from '../api/schemas/passport';
import type { NewPosting, Posting } from '../api/schemas/posting';
import type { LeaderboardRow, Roster } from '../api/schemas/selection';
import { BADGE_GOALS, BADGE_IDS, badgeProgress } from '../rules/badges';
import { TIERS, nextTierFor, tierFor } from '../rules/points';
import { reliabilityTier } from '../rules/reliability';
import { formatTime } from '../shared/lib/formatDate';
import { BADGE_TEXT } from './fixtures/badges';
import { GENERIC_EXCEPTION, PRACTICE_INTRO, PUBLISHED_RELAYS, RELAY_EXCEPTIONS } from './fixtures/relay';
import { MISSION } from './fixtures/mission';
import { PEOPLE, PERSON_IDS, type PersonId } from './fixtures/people';
import { FLOOR, SEED_TASKS } from './fixtures/postings';
import {
  candidates,
  choseTask,
  hasOpenSeat,
  invitable,
  ineligibleReason,
  metricsFor,
  rankApplicants,
  seatsFilled,
  shiftOf,
} from './selection';
import { avatarOf, nameOf, passportCodeOf } from './profile';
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
    noShows: [],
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
    lateArrival: shift.lateArrival,
    passCode: shift.passCode,
    briefing: briefing ? { score: briefing.score, outOf: briefing.outOf } : null,
    pointsAwarded: state.records.find(mine)?.points ?? null,
  };
}

/** The times of the shift as a round of the relay: each card goes on the time it happens. */
function timelineRound(posting: MockPosting, task: MockTask): RelayRound | null {
  const main = posting.slots.find((slot) => slot.isMain);
  if (!main) return null;
  const moments = [
    {
      id: 'arrive',
      time: posting.meetTime,
      label: 'Meet your team',
      detail: task.meetingPlace,
      feedback: `Volunteers meet at ${formatTime(posting.meetTime)}, before the event starts.`,
    },
    {
      id: 'start',
      time: main.startTime,
      label: 'Main event starts',
      detail: 'Guests are arriving',
      feedback: `The main event starts at ${formatTime(main.startTime)}.`,
    },
    {
      id: 'end',
      time: main.endTime,
      label: 'Main event finishes',
      detail: 'Hand over before you leave',
      feedback: `The main event finishes at ${formatTime(main.endTime)}.`,
    },
    // Two moments at the same time would make two identical destinations, so only the first is kept.
  ].filter((moment, index, all) => all.findIndex((other) => other.time === moment.time) === index);

  return {
    id: 'timeline',
    title: 'Build your shift timeline',
    instruction: 'Put each card on the time it happens.',
    destinations: moments.map(({ id, time }) => ({ id, label: formatTime(time) })),
    // Handed over out of order, so the timeline has to be worked out.
    cards: moments
      .map(({ id, label, detail, feedback }) => ({ id, label, detail, destination: id, feedback }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  };
}

/** What to do at the start of the shift, when something goes wrong, and at the end. */
function stationRound(posting: MockPosting, task: MockTask): RelayRound {
  const exception = RELAY_EXCEPTIONS[task.roleName] ?? GENERIC_EXCEPTION;
  return {
    id: 'station',
    title: `Run your station: ${task.title}`,
    instruction: 'Route each situation to the right next step.',
    destinations: [
      { id: 'station', label: task.meetingPlace },
      { id: 'lead', label: 'Ask the lead' },
      { id: 'finish', label: 'End of shift' },
    ],
    cards: [
      {
        id: 'start',
        label: 'Start the shift',
        detail: `Meet your team at ${formatTime(posting.meetTime)}`,
        destination: 'station',
        feedback: 'Start at the meeting place for your role.',
      },
      {
        id: 'exception',
        label: exception.label,
        detail: 'A colleague asks you to handle the issue',
        destination: 'lead',
        feedback: exception.feedback,
      },
      {
        id: 'handover',
        label: 'Close the station',
        detail: 'Your team is ready to pack down',
        destination: 'finish',
        feedback: 'Hand over any open issues before packing down.',
      },
    ],
  };
}

/** A posting with a relay written from its published programme uses it, except for roles away from the desk. */
function relayFor(posting: MockPosting, task: MockTask): Pick<Briefing, 'relay' | 'relayIntro' | 'relayLinks'> {
  const published = PUBLISHED_RELAYS[posting.id];
  if (published && task.roleName !== FLOOR) return published;

  const timeline = timelineRound(posting, task);
  return {
    relay: [...(timeline ? [timeline] : []), stationRound(posting, task)],
    relayIntro: PRACTICE_INTRO,
    relayLinks: [],
  };
}

export function toBriefing(posting: MockPosting, task: MockTask): Briefing {
  return { taskTitle: task.title, duties: task.duties, scenarios: task.scenarios, ...relayFor(posting, task) };
}

export function toParticipation(state: MockState, posting: MockPosting, person: PersonId): Participation {
  const shift = shiftOf(posting, person);
  return {
    application: posting.applications[person] ?? null,
    shift: shift ? toShift(state, posting, shift) : null,
    released: posting.released.includes(person),
    noShow: posting.noShows.includes(person),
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
          volunteerName: nameOf(state, shift.person),
          status: shift.status,
          offerReason: shift.reason,
          late: shift.late,
          lateArrival: shift.lateArrival,
        })),
      candidates: hasOpenSeat(posting, task)
        ? candidates(state, posting, task).map(({ person, total }) => ({
            volunteerId: person,
            name: nameOf(state, person),
            total,
            chosen: choseTask(posting.applications[person], task),
          }))
        : [],
      invitable: hasOpenSeat(posting, task)
        ? invitable(state, posting, task).map((person) => ({ volunteerId: person, name: nameOf(state, person) }))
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
          name: nameOf(state, shift.person),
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
    released: posting.released
      .filter((person) => !posting.noShows.includes(person))
      .map((person) => nameOf(state, person)),
    noShows: posting.noShows.map((person) => nameOf(state, person)),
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
  if (posting.noShows.includes(person)) return { kind: 'no-show' };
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
        name: nameOf(state, person),
        daysWaiting: PEOPLE[person].daysWaiting,
        prioritised,
        scoredTask: { id: task.id, title: task.title },
        chosenTask: { id: chosen.id, title: chosen.title },
        alsoTasks: posting.tasks.filter((t) => application.alsoTaskIds.includes(t.id)).map(toTaskRef),
        eligibleTasks: posting.tasks.filter((t) => ineligibleReason(state, posting, person, t) === null).map(toTaskRef),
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
        reliability: reliabilityTier(metricsFor(state, person)),
        history: recordsOf(state, person)
          .toReversed()
          .map(({ eventName, taskTitle }) => ({ eventName, taskTitle })),
        verifiedSkills: [...new Set(recordsOf(state, person).map((record) => record.skill))],
        standing: toStanding(state, posting, person, task),
      };
    },
  );
}

const toTaskRef = ({ id, title }: MockTask) => ({ id, title });

const recordsOf = (state: MockState, person: PersonId) => state.records.filter((r) => r.person === person);

const pointsOf = (state: MockState, person: PersonId): number =>
  recordsOf(state, person).reduce((sum, r) => sum + r.points, 0);

export function toMission(state: MockState): Mission {
  const candidate = (person: PersonId) => ({ volunteerId: person, name: nameOf(state, person) });
  return {
    eventName: MISSION.event.name,
    listingUrl: MISSION.event.listingUrl,
    taskTitle: SEED_TASKS.buddy.title,
    duties: SEED_TASKS.buddy.duties,
    meetingPlace: MISSION.meetingPlace,
    meetTime: MISSION.meetTime,
    lateTime: MISSION.lateTime,
    hours: MISSION.hours,
    leadName: nameOf(state, MISSION.lead),
    buddy: candidate(MISSION.buddy),
    waitlist: MISSION.waitlist.map(candidate),
  };
}

export function toMissionStampResult(state: MockState, person: PersonId): MissionStampResult {
  const points = pointsOf(state, person);
  return { points, tier: tierFor(points)?.name ?? null };
}

export function toIntakePreview(state: MockState, posting: MockPosting, person: PersonId): IntakePreview {
  return {
    passportCode: passportCodeOf(person),
    name: nameOf(state, person),
    returning: recordsOf(state, person).length > 0,
    reliability: reliabilityTier(metricsFor(state, person)),
    tasks: posting.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      ineligibleReason: ineligibleReason(state, posting, person, task),
    })),
    slots: posting.slots.map(({ id, label, isMain }) => ({ id, label, isMain })),
  };
}

export function toPracticeSummary(state: MockState, person: PersonId) {
  const runs = state.practiceRuns.filter((run) => run.person === person);
  const latest = runs.at(-1);
  return { runs: runs.length, latest: latest ? { seconds: latest.seconds, retries: latest.retries } : null };
}

export function toPassport(state: MockState, person: PersonId): Passport {
  const records = recordsOf(state, person);
  const briefings = state.briefings.filter((b) => b.person === person);
  const points = pointsOf(state, person);
  const progress = badgeProgress({
    shifts: records,
    briefings: briefings.map(({ score, outOf }) => ({ score, outOf })),
  });
  const verifiedSkills = new Set(records.map((r) => r.skill));
  const skillNames = [...new Set([...verifiedSkills, ...PEOPLE[person].skills])];

  return {
    name: nameOf(state, person),
    avatar: avatarOf(state, person),
    memberNo: PEOPLE[person].memberNo,
    passportCode: passportCodeOf(person),
    points,
    hours: records.reduce((sum, r) => sum + r.hours, 0),
    tier: tierFor(points)?.name ?? null,
    nextTier: nextTierFor(points),
    tiers: [...TIERS],
    badges: BADGE_IDS.map((id) => ({
      id,
      ...BADGE_TEXT[id],
      earned: progress[id] === BADGE_GOALS[id],
      progress: { count: progress[id], goal: BADGE_GOALS[id] },
    })),
    practice: toPracticeSummary(state, person),
    skills: skillNames.map((name) => ({ name, verified: verifiedSkills.has(name) })),
    reliability: reliabilityTier(metricsFor(state, person)),
    noShowEvents: state.postings.filter((posting) => posting.noShows.includes(person)).map((p) => p.eventName),
    records: records.map(
      ({ eventName, date, taskTitle, hours, points: awarded, onTime, mentored, feedback, stamp }) => ({
        eventName,
        date,
        taskTitle,
        hours,
        points: awarded,
        onTime,
        mentored,
        feedback,
        stamp,
      }),
    ),
    briefings: briefings.map(({ eventName, taskTitle, score, outOf }) => ({ eventName, taskTitle, score, outOf })),
  };
}

/** Everyone, by points. Ties break by name. */
export function toStandings(state: MockState) {
  return PERSON_IDS.map((person) => {
    const points = pointsOf(state, person);
    return { volunteerId: person, name: nameOf(state, person), points, tier: tierFor(points)?.name ?? null };
  }).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
}
