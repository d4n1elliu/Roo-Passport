import type { Posting } from '../../api/schemas/posting';
import { formatTimeRange } from '../../shared/lib/formatDate';

/** The hours of the window every role is needed for, or a dash when a posting has not marked one. */
export function mainShiftHours(posting: Posting): string {
  const main = posting.slots.find((slot) => slot.isMain);
  return main ? formatTimeRange(main.startTime, main.endTime) : '–';
}
