import { z } from 'zod';
import type { Passport } from '../../api/schemas/passport';
import { decodeFromUrl, encodeForUrl } from '../../shared/lib/urlCode';

// Raised whenever the shape changes, so a link made by an older version is refused, not misread.
const CERTIFICATE_VERSION = 1;
const ID_PREFIX = 'VPC';
const SEQUENCE_DIGITS = 2;

/** One verified shift as a certificate, small enough to be carried in a link. */
const CertificateSchema = z.object({
  v: z.literal(CERTIFICATE_VERSION),
  id: z.string(),
  name: z.string(),
  eventName: z.string(),
  taskTitle: z.string(),
  /** ISO date of the event, or null when the event has not published one. */
  date: z.iso.date().nullable(),
  hours: z.number(),
});

export type Certificate = z.infer<typeof CertificateSchema>;

/**
 * The certificate for one of a Passport's verified shifts, by its place in `records`. The id is the member number
 * and that place, so it stays the same every time the certificate is opened. null when there is no such shift.
 */
export function toCertificate(passport: Passport, recordIndex: number): Certificate | null {
  const record = passport.records[recordIndex];
  if (!record) return null;
  return {
    v: CERTIFICATE_VERSION,
    id: `${ID_PREFIX}-${passport.memberNo}-${String(recordIndex + 1).padStart(SEQUENCE_DIGITS, '0')}`,
    name: passport.name,
    eventName: record.eventName,
    taskTitle: record.taskTitle,
    date: record.date,
    hours: record.hours,
  };
}

export const encodeCertificate = (certificate: Certificate): string => encodeForUrl(certificate);

/** Decodes and validates a certificate from a link. Anything malformed gives null. */
export function decodeCertificate(code: string): Certificate | null {
  try {
    return CertificateSchema.parse(decodeFromUrl(code));
  } catch {
    return null;
  }
}
