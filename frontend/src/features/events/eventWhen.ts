import type { Event } from '../../api/schemas/event';
import { formatDateRange, formatTime, formatTimeRange } from '../../shared/lib/formatDate';

/** The date line for a listing, with times only when the organiser has published them. */
export function eventWhen({ startDate, endDate, startTime, endTime }: Event): string {
  const dates = formatDateRange(startDate, endDate);
  if (!startTime) return dates;
  const times = endTime ? formatTimeRange(startTime, endTime) : `from ${formatTime(startTime)}`;
  return `${dates} · ${times}`;
}
