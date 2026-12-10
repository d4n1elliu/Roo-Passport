import { z } from 'zod';

export const EventSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(['hackathon', 'conference', 'meetup']),
  /** Calendar dates at the venue, so they read the same in every time zone. */
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  /** Local times at the venue. null when the organiser has only published dates. */
  startTime: z.iso.time().nullable(),
  endTime: z.iso.time().nullable(),
  venue: z.string(),
  /** The organiser's own page for the event. */
  listingUrl: z.url(),
  /** The organiser's own cover image, served from their site. null when there is none. */
  coverUrl: z.url().nullable(),
});

export type Event = z.infer<typeof EventSchema>;
export type EventKind = Event['kind'];
