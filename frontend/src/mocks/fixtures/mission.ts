import { EVENTS } from './events';
import type { PersonId } from './people';

/** The Shift Missions scenario is set at this listing. Its roster, floor plan and passes are made up. */
const [MISSION_EVENT] = EVENTS;
if (!MISSION_EVENT) throw new Error('The mission needs an event listing.');

export const MISSION = {
  event: MISSION_EVENT,
  meetingPlace: 'Demo welcome desk',
  meetTime: '08:45',
  lateTime: '09:10',
  hours: 2,
  lead: 'alex',
  buddy: 'sam',
  waitlist: ['maya', 'ellie'],
} as const satisfies Record<string, unknown> & { lead: PersonId; buddy: PersonId; waitlist: readonly PersonId[] };
