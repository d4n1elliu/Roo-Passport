import { z } from 'zod';
import type { Passport } from '../../api/schemas/passport';
import { formatEventDate } from '../../shared/lib/formatDate';

// Raised whenever the shape changes, so a link made by an older version is refused, not misread.
const SNAPSHOT_VERSION = 3;

/** A read-only copy of a Passport, small enough to be carried in a link. */
const SnapshotSchema = z.object({
  v: z.literal(SNAPSHOT_VERSION),
  name: z.string(),
  avatar: z.string(),
  memberNo: z.string(),
  tier: z.string().nullable(),
  points: z.number(),
  hours: z.number(),
  issued: z.string(),
  badges: z.array(z.object({ id: z.string(), name: z.string() })),
  skills: z.array(z.string()),
  shifts: z.array(z.object({ event: z.string(), date: z.string(), role: z.string(), points: z.number() })),
});

export type Snapshot = z.infer<typeof SnapshotSchema>;

export function toSnapshot(passport: Passport, issued: string): Snapshot {
  return {
    v: SNAPSHOT_VERSION,
    name: passport.name,
    avatar: passport.avatar,
    memberNo: passport.memberNo,
    tier: passport.tier,
    points: passport.points,
    hours: passport.hours,
    issued,
    badges: passport.badges.filter((badge) => badge.earned).map(({ id, name }) => ({ id, name })),
    skills: passport.skills.filter((skill) => skill.verified).map((skill) => skill.name),
    shifts: passport.records.map((record) => ({
      event: record.eventName,
      date: formatEventDate(record.date),
      role: record.taskTitle,
      points: record.points,
    })),
  };
}

/** Base64 that is safe in a URL path: no "+", "/" or padding. */
export function encodeSnapshot(snapshot: Snapshot): string {
  const bytes = new TextEncoder().encode(JSON.stringify(snapshot));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Decodes and validates a snapshot from a link. Anything malformed gives null. */
export function decodeSnapshot(code: string): Snapshot | null {
  try {
    const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
    return SnapshotSchema.parse(JSON.parse(json));
  } catch {
    return null;
  }
}
