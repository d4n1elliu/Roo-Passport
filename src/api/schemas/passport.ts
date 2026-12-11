import { z } from 'zod';
import { PracticeSummarySchema } from './profile';
import { RELIABILITY_TIERS } from '../../rules/reliability';

/** Who recorded a ledger entry. `scenario` is the Shift Missions demo scenario. */
export const LEDGER_SOURCES = ['organiser', 'volunteer', 'scenario'] as const;
export type LedgerSource = (typeof LEDGER_SOURCES)[number];

const LedgerEntrySchema = z.object({
  eventName: z.string(),
  /** The event's date, or null when it has not published one. */
  date: z.iso.date().nullable(),
  /** Positive for a merit, negative for a demerit. */
  points: z.number(),
  /** The volunteer's points after this entry. Never below zero, so a demerit may take less than `points`. */
  balance: z.number(),
  reason: z.string(),
  source: z.enum(LEDGER_SOURCES),
});

export type LedgerEntry = z.infer<typeof LedgerEntrySchema>;

const TierSchema = z.object({ name: z.string(), at: z.number() });

const PassportRecordSchema = z.object({
  eventName: z.string(),
  /** null when the event has not published a date. */
  date: z.iso.date().nullable(),
  taskTitle: z.string(),
  hours: z.number(),
  points: z.number(),
  onTime: z.boolean(),
  mentored: z.boolean(),
  feedback: z.boolean(),
  /** True for a shift recorded by the Shift Missions scenario instead of from a posting's roster. */
  stamp: z.boolean(),
});

export type PassportRecord = z.infer<typeof PassportRecordSchema>;

const BriefingRecordSchema = z.object({
  eventName: z.string(),
  taskTitle: z.string(),
  score: z.number(),
  /** The best possible score. */
  outOf: z.number(),
});

export type BriefingRecord = z.infer<typeof BriefingRecordSchema>;

/** One volunteer's portable record. Records and briefings are oldest first. */
export const PassportSchema = z.object({
  name: z.string(),
  /** Which colours the volunteer's pixel character wears, such as "coral" or "teal". */
  avatar: z.string(),
  memberNo: z.string(),
  /** The volunteer's own code, which an organiser scans to add them to an event's applicants. */
  passportCode: z.string(),
  /** The balance of `ledger`. */
  points: z.number(),
  hours: z.number(),
  /** null below the first tier. */
  tier: z.string().nullable(),
  /** null at the top tier. */
  nextTier: TierSchema.nullable(),
  /** Every tier, lowest first. */
  tiers: z.array(TierSchema),
  badges: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      how: z.string(),
      earned: z.boolean(),
      /** How far along the volunteer is. `count` never passes `goal`, and the badge is earned when they are equal. */
      progress: z.object({ count: z.number(), goal: z.number() }),
    }),
  ),
  /** `verified` means the skill was used on a verified shift, not only self-declared. */
  skills: z.array(z.object({ name: z.string(), verified: z.boolean() })),
  reliability: z.enum(RELIABILITY_TIERS),
  /** Names of events where an organiser recorded a no-show, oldest first. */
  noShowEvents: z.array(z.string()),
  /** Doors Open practice runs from the Missions page. */
  practice: PracticeSummarySchema,
  records: z.array(PassportRecordSchema),
  briefings: z.array(BriefingRecordSchema),
  /** Every merit and demerit, oldest first. Points, tier and all badges but the briefing one come from it. */
  ledger: z.array(LedgerEntrySchema),
});

export type Passport = z.infer<typeof PassportSchema>;

/** Every volunteer by points, highest first. */
export const StandingsSchema = z.array(
  z.object({ volunteerId: z.string(), name: z.string(), points: z.number(), tier: z.string().nullable() }),
);
