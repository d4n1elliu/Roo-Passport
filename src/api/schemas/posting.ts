import { z } from 'zod';
import { WeightsSchema } from './weights';

/** Who a task is open to. A gate decides who may apply. It never changes a ranking. */
export const GateSchema = z.enum(['open', 'first-timer', 'lead-experience']);

export type Gate = z.infer<typeof GateSchema>;

export const MAX_SEATS = 50;

const SlotSchema = z.object({
  id: z.string(),
  label: z.string(),
  startTime: z.iso.time(),
  endTime: z.iso.time(),
  /** The window every task is needed for. Covering it counts most towards availability. */
  isMain: z.boolean(),
});

const TaskSchema = z.object({
  id: z.string(),
  /** The role this task belongs to, such as "Check-in". Tasks in one role are alike. */
  roleName: z.string(),
  title: z.string(),
  summary: z.string(),
  skill: z.string(),
  gate: GateSchema,
  duties: z.array(z.string()),
  meetingPlace: z.string(),
  /** How many volunteers the task needs. */
  seats: z.number(),
  /** Seats that have a volunteer offered, confirmed or checked in. A full task still takes a waitlist. */
  seatsFilled: z.number(),
  applicantCount: z.number(),
  /** Why the signed-in volunteer cannot take this task, or null when they can. */
  ineligibleReason: z.string().nullable(),
});

/** The two choices an organiser makes about who gets places at a posting. */
export const POSTING_OPTIONS = {
  /** First-time volunteers are ranked ahead of everyone else, whatever their score. */
  prioritiseFirstTimers: z.boolean(),
  /** Only members of the MLAI community can apply. */
  mlaiMembersOnly: z.boolean(),
};

export const PostingSchema = z.object({
  id: z.string(),
  eventName: z.string(),
  host: z.string(),
  /** null when the organiser's own listing is the only source for the date. */
  date: z.iso.date().nullable(),
  /** The organiser's own page, for events this app only keeps a roster for. */
  listingUrl: z.url().nullable(),
  meetTime: z.iso.time(),
  hours: z.number(),
  slots: z.array(SlotSchema),
  tasks: z.array(TaskSchema),
  ...POSTING_OPTIONS,
});

/** Just enough of a posting to list it and choose it. */
export const PostingSummarySchema = z.object({ id: z.string(), eventName: z.string() });

export type PostingSummary = z.infer<typeof PostingSummarySchema>;

export type Posting = z.infer<typeof PostingSchema>;
export type PostingTask = Posting['tasks'][number];

const Text = (label: string, max: number) =>
  z.string().trim().min(1, `Enter ${label}.`).max(max, `Keep this to ${max} characters or fewer.`);

const SHORT = 80;
const LONG = 240;

const NewTaskSchema = z.object({
  title: Text('a task title', SHORT),
  summary: Text('a one-line summary of the task', LONG),
  skill: Text('the skill this task uses', SHORT),
  gate: GateSchema,
  seats: z
    .number('Enter how many people are needed.')
    .int('Enter a whole number.')
    .min(1, 'At least 1 person is needed.')
    .max(MAX_SEATS, `A task can have at most ${MAX_SEATS} people.`),
  // Checked as a whole, so a form that edits the points as one block of text gets one message for it.
  duties: z
    .array(z.string().trim())
    .min(1, 'Add at least one briefing point.')
    .refine(
      (points) => points.every((point) => point.length > 0 && point.length <= LONG),
      `Keep each briefing point to ${LONG} characters or fewer.`,
    ),
});

export type NewTask = z.infer<typeof NewTaskSchema>;

const NewRoleSchema = z.object({
  name: Text('a role name', SHORT),
  meetingPlace: Text('where this role meets', SHORT),
  tasks: z.array(NewTaskSchema).min(1, 'Add at least one task to this role.'),
  /** Keeps this role as a template for later postings, replacing any template with the same name. */
  saveAsTemplate: z.boolean(),
});

/** A role kept from an earlier posting, ready to start a new one from. */
export const RoleTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  meetingPlace: z.string(),
  tasks: z.array(NewTaskSchema),
});

export type RoleTemplate = z.infer<typeof RoleTemplateSchema>;

const TIME_ORDER = 'This must be later than the time before it.';

/** What an organiser enters to open an event for volunteers. Times are local to the venue. */
export const NewPostingSchema = z
  .object({
    eventName: Text('the event name', SHORT),
    host: Text('who is hosting the event', SHORT),
    date: z.iso.date('Choose the date of the event.'),
    /** When volunteers should arrive. */
    meetTime: z.iso.time('Enter when volunteers should arrive.'),
    startTime: z.iso.time('Enter when the event starts.'),
    endTime: z.iso.time('Enter when the event ends.'),
    /** Present when there is setup to help with before the event. */
    setupStartTime: z.iso.time('Enter a time, or leave this empty.').optional(),
    /** Present when there is pack-down to help with after the event. */
    packdownEndTime: z.iso.time('Enter a time, or leave this empty.').optional(),
    roles: z.array(NewRoleSchema).min(1, 'Add at least one role.'),
    weights: WeightsSchema,
    ...POSTING_OPTIONS,
  })
  .check((ctx) => {
    // HH:mm strings in 24-hour time sort in clock order, so they can be compared as text.
    const { startTime, endTime, setupStartTime, packdownEndTime } = ctx.value;
    const flag = (field: string) => {
      ctx.issues.push({ code: 'custom', message: TIME_ORDER, path: [field], input: ctx.value });
    };
    if (endTime <= startTime) flag('endTime');
    if (setupStartTime !== undefined && setupStartTime >= startTime) {
      ctx.issues.push({
        code: 'custom',
        message: 'Setup must start before the event does.',
        path: ['setupStartTime'],
        input: ctx.value,
      });
    }
    if (packdownEndTime !== undefined && packdownEndTime <= endTime) flag('packdownEndTime');
  });

export type NewPosting = z.infer<typeof NewPostingSchema>;
