import type { PersonId } from './people';
import type { SeedTaskId } from './postings';

interface SeedRecord {
  person: PersonId;
  eventName: string;
  /** ISO date. */
  date: string;
  task: SeedTaskId;
  hours: number;
  onTime: boolean;
  mentored: boolean;
  feedback: boolean;
}

const PAST = {
  hack: { eventName: 'MLAI Winter Hack Night', date: '2026-06-12', hours: 4 },
  papers: { eventName: 'Paper Reading Club', date: '2026-07-09', hours: 2 },
  clinic: { eventName: 'Prompt Engineering Clinic', date: '2026-08-06', hours: 3 },
  demo: { eventName: 'Founders Demo Day', date: '2026-09-17', hours: 5 },
  study: { eventName: 'LLM Study Group', date: '2026-10-22', hours: 2 },
} as const;

const past = (
  person: PersonId,
  event: keyof typeof PAST,
  task: SeedTaskId,
  flags: { onTime?: boolean; mentored?: boolean; feedback?: boolean } = {},
): SeedRecord => ({
  person,
  ...PAST[event],
  task,
  onTime: flags.onTime ?? true,
  mentored: flags.mentored ?? false,
  feedback: flags.feedback ?? false,
});

export const SEED_RECORDS: SeedRecord[] = [
  past('alex', 'hack', 'buddy', { feedback: true }),
  past('alex', 'papers', 'floor'),
  past('alex', 'clinic', 'lead', { mentored: true, feedback: true }),
  past('alex', 'demo', 'lead', { mentored: true }),
  past('alex', 'study', 'lead', { feedback: true }),
  past('ellie', 'hack', 'buddy'),
  past('ellie', 'clinic', 'floor'),
  past('ellie', 'demo', 'floor', { feedback: true }),
  past('jordan', 'papers', 'buddy'),
  past('jordan', 'study', 'floor', { onTime: false }),
  past('aria', 'hack', 'buddy'),
  past('aria', 'papers', 'floor', { feedback: true }),
  past('aria', 'demo', 'floor', { onTime: false, mentored: true }),
  past('aria', 'study', 'floor', { feedback: true }),
];

/** Confirmed shifts the volunteer missed at past events. They match the no-shows in the person's track. */
export const SEED_NO_SHOWS: { person: PersonId; eventName: string; date: string }[] = [
  { person: 'jordan', eventName: PAST.hack.eventName, date: PAST.hack.date },
  { person: 'jordan', eventName: PAST.clinic.eventName, date: PAST.clinic.date },
];

/** First-try briefing scores (out of 3) from past events. */
export const SEED_GAMES: { person: PersonId; eventName: string; task: SeedTaskId; score: number }[] = [
  { person: 'alex', eventName: PAST.clinic.eventName, task: 'lead', score: 3 },
  { person: 'alex', eventName: PAST.demo.eventName, task: 'lead', score: 3 },
  { person: 'ellie', eventName: PAST.demo.eventName, task: 'floor', score: 2 },
  { person: 'jordan', eventName: PAST.study.eventName, task: 'floor', score: 1 },
  { person: 'aria', eventName: PAST.demo.eventName, task: 'floor', score: 3 },
  { person: 'aria', eventName: PAST.study.eventName, task: 'floor', score: 2 },
];
