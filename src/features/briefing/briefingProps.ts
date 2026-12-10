import type { Briefing } from '../../api/schemas/briefing';

/** What every way of completing a briefing is given. */
export interface BriefingProps {
  postingId: string;
  shiftId: string;
  briefing: Briefing;
}
