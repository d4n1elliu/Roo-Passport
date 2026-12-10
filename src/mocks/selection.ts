// Read-only questions about who can be offered what. State in, answers out: nothing here changes the state.

import { ineligibleReason as gateReason } from '../rules/eligibility';
import { metrics as summarise, type Metrics } from '../rules/metrics';
import { compareRank } from '../rules/ranking';
import { criterionScores, matchTotal, type CriterionScores, type Preference } from '../rules/scoring';
import { PEOPLE, PERSON_IDS, type PersonId } from './fixtures/people';
import type { MockApplication, MockPosting, MockShift, MockState, MockTask } from './state';

/** Seeded track plus what has happened in this demo: verified shifts and released spots. */
export function metricsFor(state: MockState, person: PersonId): Metrics {
  const { track } = PEOPLE[person];
  const mine = state.records.filter((r) => r.person === person);
  const live = mine.filter((r) => r.postingId !== null);
  const liveReleases = state.postings.filter((posting) => posting.released.includes(person)).length;

  return summarise({
    committed: track.committed + live.length + liveReleases,
    attended: track.attended + live.length,
    onTime: track.onTime + live.filter((r) => r.onTime).length,
    released: track.released + liveReleases,
    hours: mine.reduce((sum, r) => sum + r.hours, 0),
    briefingScores: state.briefings.filter((b) => b.person === person).map((b) => b.score),
  });
}

/** Returns the reason a person cannot take a task, or null if they can. */
export function ineligibleReason(state: MockState, person: PersonId, task: MockTask): string | null {
  return gateReason(task.gate, {
    leadExperience: PEOPLE[person].leadExperience,
    events: metricsFor(state, person).events,
  });
}

export const shiftOf = (posting: MockPosting, person: PersonId): MockShift | undefined =>
  posting.shifts.find((shift) => shift.person === person);

export const seatsFilled = (posting: MockPosting, task: MockTask): number =>
  posting.shifts.filter((shift) => shift.taskId === task.id).length;

export const hasOpenSeat = (posting: MockPosting, task: MockTask): boolean => seatsFilled(posting, task) < task.seats;

function preference(posting: MockPosting, chosenTaskId: string | undefined, task: MockTask): Preference {
  if (chosenTaskId === task.id) return 'this-task';
  const chosen = posting.tasks.find((t) => t.id === chosenTaskId);
  return chosen?.roleName === task.roleName ? 'same-group' : 'other';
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
    preference: preference(posting, application?.taskId, task),
    hasSkill: PEOPLE[person].skills.includes(task.skill),
    windowsCovered: offered.length,
    windowsTotal: posting.slots.length,
    coversMainWindow: offered.some((slot) => slot.isMain),
    daysWaiting: PEOPLE[person].daysWaiting,
  });
  return { scores, total: matchTotal(scores, posting.weights) };
}

const rankKey = ({ person, total }: { person: PersonId; total: number }) => ({
  total,
  daysWaiting: PEOPLE[person].daysWaiting,
  name: PEOPLE[person].name,
});

const byRank = (a: { person: PersonId; total: number }, b: { person: PersonId; total: number }): number =>
  compareRank(rankKey(a), rankKey(b));

/** Applicants who could be offered this task right now, best match first. */
export function candidates(
  state: MockState,
  posting: MockPosting,
  task: MockTask,
): { person: PersonId; total: number }[] {
  return PERSON_IDS.filter(
    (person) =>
      posting.applications[person] !== undefined &&
      !posting.released.includes(person) &&
      shiftOf(posting, person) === undefined &&
      ineligibleReason(state, person, task) === null,
  )
    .map((person) => ({ person, total: matchScore(state, posting, person, task).total }))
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
    return [{ person, task, chosen, application, ...matchScore(state, posting, person, task) }];
  })
    .sort(byRank)
    .map((row, index) => ({ ...row, rank: index + 1 }));
}
