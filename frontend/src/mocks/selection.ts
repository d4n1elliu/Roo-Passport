// Read-only questions about who can be offered what. State in, answers out: nothing here changes the state.

import { ineligibleReason as gateReason, isFirstTimer } from '../rules/eligibility';
import { metrics as summarise, type Metrics } from '../rules/metrics';
import { compareRank } from '../rules/ranking';
import { criterionScores, matchTotal, type CriterionScores, type Preference } from '../rules/scoring';
import { PEOPLE, PERSON_IDS, type PersonId } from './fixtures/people';
import { nameOf } from './profile';
import type { MockApplication, MockPosting, MockShift, MockState, MockTask } from './state';

/** Seeded track plus what has happened in this demo: verified shifts, released spots and recorded no-shows. */
export function metricsFor(state: MockState, person: PersonId): Metrics {
  const { track } = PEOPLE[person];
  const mine = state.records.filter((r) => r.person === person);
  const live = mine.filter((r) => r.postingId !== null);
  const left = state.postings.filter((posting) => posting.released.includes(person));
  // A no-show is a commitment that was neither attended nor released, which is how the rules count one.
  const liveReleases = left.filter((posting) => !posting.noShows.includes(person)).length;

  return summarise({
    committed: track.committed + live.length + left.length,
    attended: track.attended + live.length,
    onTime: track.onTime + live.filter((r) => r.onTime).length,
    released: track.released + liveReleases,
    hours: mine.reduce((sum, r) => sum + r.hours, 0),
    briefings: state.briefings.filter((b) => b.person === person),
  });
}

export function ineligibleReason(
  state: MockState,
  posting: MockPosting,
  person: PersonId,
  task: MockTask,
): string | null {
  return gateReason(
    { gate: task.gate, mlaiMembersOnly: posting.mlaiMembersOnly },
    {
      leadExperience: PEOPLE[person].leadExperience,
      mlaiMember: PEOPLE[person].mlaiMember,
      events: metricsFor(state, person).events,
    },
  );
}

/** True when the posting puts first-timers first and this person is one. */
const isPrioritised = (state: MockState, posting: MockPosting, person: PersonId): boolean =>
  posting.prioritiseFirstTimers && isFirstTimer(metricsFor(state, person));

export const shiftOf = (posting: MockPosting, person: PersonId): MockShift | undefined =>
  posting.shifts.find((shift) => shift.person === person);

export const seatsFilled = (posting: MockPosting, task: MockTask): number =>
  posting.shifts.filter((shift) => shift.taskId === task.id).length;

export const hasOpenSeat = (posting: MockPosting, task: MockTask): boolean => seatsFilled(posting, task) < task.seats;

export const choseTask = (application: MockApplication | undefined, task: MockTask): boolean =>
  application !== undefined && (application.taskId === task.id || application.alsoTaskIds.includes(task.id));

/** Every task the volunteer said they would take counts as chosen, not only the first one. */
function preference(posting: MockPosting, application: MockApplication | undefined, task: MockTask): Preference {
  if (choseTask(application, task)) return 'this-task';
  const sameGroup = posting.tasks.some((t) => t.roleName === task.roleName && choseTask(application, t));
  return sameGroup ? 'same-group' : 'other';
}

function matchScore(
  state: MockState,
  posting: MockPosting,
  person: PersonId,
  task: MockTask,
): { total: number; scores: CriterionScores } {
  const application = posting.applications[person];
  const offered = posting.slots.filter((slot) => application?.slotIds.includes(slot.id));
  const scores = criterionScores({
    metrics: metricsFor(state, person),
    preference: preference(posting, application, task),
    hasSkill: PEOPLE[person].skills.includes(task.skill),
    windowsCovered: offered.length,
    windowsTotal: posting.slots.length,
    coversMainWindow: offered.some((slot) => slot.isMain),
    daysWaiting: PEOPLE[person].daysWaiting,
  });
  return { scores, total: matchTotal(scores, posting.weights) };
}

interface Scored {
  person: PersonId;
  name: string;
  total: number;
  prioritised: boolean;
}

const rankKey = ({ person, name, total, prioritised }: Scored) => ({
  total,
  prioritised,
  daysWaiting: PEOPLE[person].daysWaiting,
  name,
});

const byRank = (a: Scored, b: Scored): number => compareRank(rankKey(a), rankKey(b));

/** Applicants who could be offered this task right now, best match first. */
const canBeOffered = (state: MockState, posting: MockPosting, person: PersonId, task: MockTask): boolean =>
  !posting.released.includes(person) &&
  shiftOf(posting, person) === undefined &&
  ineligibleReason(state, posting, person, task) === null;

/** Volunteers who have not applied to this posting but could be invited to this task directly, by name. */
export function invitable(state: MockState, posting: MockPosting, task: MockTask): PersonId[] {
  return PERSON_IDS.filter(
    (person) => posting.applications[person] === undefined && canBeOffered(state, posting, person, task),
  ).sort((a, b) => nameOf(state, a).localeCompare(nameOf(state, b)));
}

export function candidates(state: MockState, posting: MockPosting, task: MockTask): Scored[] {
  return PERSON_IDS.filter(
    (person) => posting.applications[person] !== undefined && canBeOffered(state, posting, person, task),
  )
    .map((person) => ({
      person,
      name: nameOf(state, person),
      total: matchScore(state, posting, person, task).total,
      prioritised: isPrioritised(state, posting, person),
    }))
    .sort(byRank);
}

/** Builds the offer for a person, stamping the reason with their current match score. */
export function offer(
  state: MockState,
  posting: MockPosting,
  task: MockTask,
  person: PersonId,
  why: string,
): MockShift {
  const { total } = matchScore(state, posting, person, task);
  return {
    id: crypto.randomUUID(),
    taskId: task.id,
    person,
    status: 'offered',
    reason: `${why} · ${total}/100 match`,
    score: total,
    late: false,
    lateArrival: null,
    passCode: null,
  };
}

export interface RankedApplicant {
  rank: number;
  person: PersonId;
  /** The task this row is scored against: the one asked for, or the applicant's own choice. */
  task: MockTask;
  chosen: MockTask;
  application: MockApplication;
  total: number;
  prioritised: boolean;
  scores: CriterionScores;
}

/** Every applicant for a posting, best match first. Pass a task to score everyone against it. */
export function rankApplicants(
  state: MockState,
  posting: MockPosting,
  scoreAgainst: MockTask | null,
): RankedApplicant[] {
  return PERSON_IDS.flatMap((person) => {
    const application = posting.applications[person];
    const chosen = posting.tasks.find((task) => task.id === application?.taskId);
    if (!application || !chosen) return [];
    const task = scoreAgainst ?? chosen;
    const prioritised = isPrioritised(state, posting, person);
    return [
      {
        person,
        name: nameOf(state, person),
        task,
        chosen,
        application,
        prioritised,
        ...matchScore(state, posting, person, task),
      },
    ];
  })
    .sort(byRank)
    .map((row, index) => ({ ...row, rank: index + 1 }));
}
