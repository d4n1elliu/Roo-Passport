const LOCALE = 'en-AU';
/** Event dates and times are already local to the venue, so they are formatted as written, with no zone shift. */
const TIME_ZONE = 'UTC';

const singleDay = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: TIME_ZONE,
});
const dayRange = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: TIME_ZONE,
});
const clock = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit', timeZone: TIME_ZONE });

const atMidnight = (isoDate: string): Date => new Date(`${isoDate}T00:00Z`);

/** "Saturday 5 December 2026" for one day, "7–8 December 2026" for several. */
export function formatDateRange(startDate: string, endDate: string): string {
  return startDate === endDate
    ? singleDay.format(atMidnight(startDate))
    : dayRange.formatRange(atMidnight(startDate), atMidnight(endDate));
}

/** "6:00 pm" from "18:00". */
export function formatTime(isoTime: string): string {
  return clock.format(new Date(`1970-01-01T${isoTime}Z`));
}

/** "6:00 pm – 10:00 pm". */
export function formatTimeRange(startTime: string, endTime: string): string {
  return `${formatTime(startTime)} – ${formatTime(endTime)}`;
}

/** A one-day event's date in full, or a pointer to the organiser when no date has been published. */
export function formatEventDate(isoDate: string | null): string {
  return isoDate === null ? 'See the official listing for dates' : formatDateRange(isoDate, isoDate);
}
