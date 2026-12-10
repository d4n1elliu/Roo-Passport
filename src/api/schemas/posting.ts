import { z } from 'zod';

const SlotSchema = z.object({
  id: z.string(),
  label: z.string(),
  startTime: z.iso.time(),
  endTime: z.iso.time(),
  /** The window every role is needed for. Covering it counts most towards availability. */
  isMain: z.boolean(),
});

const RoleSchema = z.object({
  id: z.string(),
  title: z.string(),
  group: z.string(),
  summary: z.string(),
  skill: z.string(),
  requirement: z.string(),
  duties: z.array(z.string()),
  meetingPlace: z.string(),
  filled: z.boolean(),
  applicantCount: z.number(),
  /** Why the signed-in volunteer cannot take this role, or null when they can. */
  ineligibleReason: z.string().nullable(),
});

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
  roles: z.array(RoleSchema),
});

/** Just enough of a posting to list it and choose it. */
export const PostingSummarySchema = z.object({ id: z.string(), eventName: z.string() });

export type PostingSummary = z.infer<typeof PostingSummarySchema>;

export type Posting = z.infer<typeof PostingSchema>;
export type PostingRole = Posting['roles'][number];
