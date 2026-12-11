export interface DrillResult {
  seconds: number;
  /** Tasks taken to a wrong station along the way. */
  retries: number;
}

export interface Station {
  id: string;
  name: string;
  /** What the station shows before and after its level is cleared. */
  waiting: string;
  ready: string;
  /** The station's picture as rows of pixels: Y yellow, T teal, D dark. */
  art: string[];
}

export interface Level {
  /** The id of the station this level's task belongs at. */
  stationId: string;
  name: string;
  title: string;
  detail: string;
  /** Shown when the task is taken to the wrong station. */
  hint: string;
  /** Shown when the level is cleared. */
  outcome: string;
}

export const STATIONS: Station[] = [
  {
    id: 'desk',
    name: 'Welcome desk',
    waiting: 'Queue building',
    ready: 'Queue moving',
    art: ['...YYY...', '..YYYYY..', '...DDD...', '..TTTTT..', 'DDDDDDDDD', 'DYYYYYYYD', '.DDDDDDD.'],
  },
  {
    id: 'entry',
    name: 'Event floor',
    waiting: 'Guest needs assistance',
    ready: 'Guest guided',
    art: ['...TT....', '...TTT...', '.TTTTTT..', '.TTTTTTT.', '.TTTTTT..', '...TTT...', '...TT....'],
  },
  {
    id: 'food',
    name: 'Catering station',
    waiting: 'Cover needed',
    ready: 'Backup assigned',
    art: ['....Y....', '...YYY...', '..DDDDD..', '.DYYYYYD.', 'DYYYYYYYD', 'DDDDDDDDD', '.TTTTTTT.'],
  },
];

/** Played in this order, one task at a time. */
export const LEVELS: Level[] = [
  {
    stationId: 'desk',
    name: 'Manage the queue',
    title: 'Attendees are queuing at the doors',
    detail: 'Get the guest list and ask Alex to open a second line.',
    hint: 'Alex manages the guest list at the welcome desk.',
    outcome: 'The extra check-in line gets arrivals moving.',
  },
  {
    stationId: 'entry',
    name: 'Guide a guest',
    title: 'A guest asks for a step-free route',
    detail: 'Ask the team that guides guests to help them find the marked route.',
    hint: 'The event floor team helps guests with venue routes.',
    outcome: 'The floor team meets the guest and shows them the step-free route.',
  },
  {
    stationId: 'food',
    name: 'Cover catering',
    title: 'Catering volunteer is running late',
    detail: 'Hand the setup over to the backup assigned to this duty.',
    hint: 'The catering backup is assigned to the catering station.',
    outcome: 'The catering backup takes over before the opening briefing.',
  },
];
