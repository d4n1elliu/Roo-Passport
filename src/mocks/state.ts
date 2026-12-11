import { z } from 'zod';
import { PracticeRunSchema, ProfileSchema } from '../api/schemas/profile';
import { ScenarioSchema } from '../api/schemas/briefing';
import { LateArrivalSchema, ShiftStatusSchema } from '../api/schemas/participation';
import { LEDGER_SOURCES } from '../api/schemas/passport';
import { GateSchema, POSTING_OPTIONS, RoleTemplateSchema } from '../api/schemas/posting';
import { WeightsSchema } from '../api/schemas/weights';
import { LEDGER_KINDS, meritsFor } from '../rules/ledger';
import { pointsFor } from '../rules/points';
import { SEED_GAMES, SEED_NO_SHOWS, SEED_RECORDS } from './fixtures/history';
import { PERSON_IDS } from './fixtures/people';
import { SEED_TASKS, seedPostings, seedTemplates } from './fixtures/postings';
import { SCENARIOS } from './fixtures/scenarios';

/** Bump the version when MockState changes shape, so stale saves are ignored rather than misread. */
const STATE_KEY = 'volunteer-passport:mock:v13';

const PersonIdSchema = z.enum(PERSON_IDS);

export type Scenario = z.infer<typeof ScenarioSchema>;

const TaskSchema = z.object({
  id: z.string(),
  roleName: z.string(),
  title: z.string(),
  summary: z.string(),
  skill: z.string(),
  gate: GateSchema,
  duties: z.array(z.string()),
  meetingPlace: z.string(),
  seats: z.number(),
  /** Empty for a task an organiser created by hand: its briefing is the duties alone. */
  scenarios: z.array(ScenarioSchema),
});

export type MockTask = z.infer<typeof TaskSchema>;

const ApplicationSchema = z.object({
  taskId: z.string(),
  alsoTaskIds: z.array(z.string()),
  slotIds: z.array(z.string()),
});

export type MockApplication = z.infer<typeof ApplicationSchema>;

const ShiftSchema = z.object({
  id: z.string(),
  taskId: z.string(),
  person: PersonIdSchema,
  status: ShiftStatusSchema,
  reason: z.string(),
  score: z.number(),
  late: z.boolean(),
  lateArrival: LateArrivalSchema,
  /** The code on the volunteer's event pass. null until the briefing is done. */
  passCode: z.string().nullable(),
});

export type MockShift = z.infer<typeof ShiftSchema>;

const PostingSchema = z.object({
  id: z.string(),
  eventName: z.string(),
  host: z.string(),
  date: z.string().nullable(),
  listingUrl: z.string().nullable(),
  meetTime: z.string(),
  hours: z.number(),
  slots: z.array(
    z.object({ id: z.string(), label: z.string(), startTime: z.string(), endTime: z.string(), isMain: z.boolean() }),
  ),
  tasks: z.array(TaskSchema),
  weights: WeightsSchema,
  ...POSTING_OPTIONS,
  applications: z.partialRecord(PersonIdSchema, ApplicationSchema),
  shifts: z.array(ShiftSchema),
  released: z.array(PersonIdSchema),
  /** Volunteers recorded as missing a confirmed shift. Each is in `released` as well. */
  noShows: z.array(PersonIdSchema),
});

export type MockPosting = z.infer<typeof PostingSchema>;

const RecordSchema = z.object({
  person: PersonIdSchema,
  /** Set for shifts verified in this demo; null for seeded past events. */
  postingId: z.string().nullable(),
  eventName: z.string(),
  /** ISO date, or null when the event has not published one. */
  date: z.string().nullable(),
  taskTitle: z.string(),
  skill: z.string(),
  hours: z.number(),
  points: z.number(),
  onTime: z.boolean(),
  mentored: z.boolean(),
  feedback: z.boolean(),
  /** True for a shift recorded by the Shift Missions scenario. */
  stamp: z.boolean(),
});

const LedgerEntrySchema = z.object({
  person: PersonIdSchema,
  eventName: z.string(),
  date: z.string().nullable(),
  kind: z.enum(LEDGER_KINDS),
  source: z.enum(LEDGER_SOURCES),
});

type MockLedgerEntry = z.infer<typeof LedgerEntrySchema>;

const BriefingResultSchema = z.object({
  person: PersonIdSchema,
  postingId: z.string().nullable(),
  eventName: z.string(),
  taskTitle: z.string(),
  /** Quiz questions answered correctly on the first try. */
  score: z.number(),
  outOf: z.number(),
});

/** Everything the mock API remembers. It stands in for the backend's database. */
const StateSchema = z.object({
  postings: z.array(PostingSchema),
  templates: z.array(RoleTemplateSchema),
  records: z.array(RecordSchema),
  briefings: z.array(BriefingResultSchema),
  /** Every merit and demerit in the order it was recorded. Points are a volunteer's balance of these. */
  ledger: z.array(LedgerEntrySchema),
  /** Display names and avatars volunteers have chosen. Anyone absent keeps what their account started with. */
  profiles: z.partialRecord(PersonIdSchema, ProfileSchema),
  /** Finished Doors Open practice runs, oldest first. */
  practiceRuns: z.array(PracticeRunSchema.extend({ person: PersonIdSchema })),
});

export type MockState = z.infer<typeof StateSchema>;

/** Past events' merits and no-shows in date order, so each volunteer's balance runs the way it happened. */
function seedLedger(): MockLedgerEntry[] {
  const merits = SEED_RECORDS.flatMap(({ person, eventName, date, ...recognition }) =>
    meritsFor(recognition).map((kind): MockLedgerEntry => ({ person, eventName, date, kind, source: 'organiser' })),
  );
  const noShows = SEED_NO_SHOWS.map((missed): MockLedgerEntry => ({ ...missed, kind: 'no-show', source: 'organiser' }));
  return [...merits, ...noShows].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
}

function initialState(): MockState {
  return {
    postings: seedPostings(),
    templates: seedTemplates(),
    records: SEED_RECORDS.map(({ task, ...record }) => ({
      ...record,
      postingId: null,
      taskTitle: SEED_TASKS[task].title,
      skill: SEED_TASKS[task].skill,
      points: pointsFor(record),
      stamp: false,
    })),
    briefings: SEED_GAMES.map(({ task, ...game }) => ({
      ...game,
      postingId: null,
      taskTitle: SEED_TASKS[task].title,
      outOf: SCENARIOS[task].length,
    })),
    ledger: seedLedger(),
    profiles: {},
    practiceRuns: [],
  };
}

/** A fresh copy of the saved state, safe for a handler to change and pass to saveState. */
export function loadState(): MockState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    const saved = StateSchema.safeParse(raw === null ? null : JSON.parse(raw));
    return saved.success ? saved.data : initialState();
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

export function resetState(): void {
  saveState(initialState());
}
