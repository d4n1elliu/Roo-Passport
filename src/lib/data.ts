// Typed seed data and rules. Everything here is static; live state lives in logic.ts / store.tsx.

import type { Gate } from '../rules/eligibility';
import type { CriterionId } from '../rules/scoring';

export const PERSON_IDS = ['maya', 'alex', 'sam', 'ellie', 'jordan', 'aria'] as const;
export type PersonId = (typeof PERSON_IDS)[number];

export const EVENT_IDS = ['ai-night', 'skills-workshop', 'sydney-festival', 'vivid-sydney', 'city2surf'] as const;
export type EventId = (typeof EVENT_IDS)[number];

export const ROLE_IDS = ['lead', 'buddy', 'floor'] as const;
export type RoleId = (typeof ROLE_IDS)[number];

export const SLOT_IDS = ['setup', 'main', 'packdown'] as const;
export type SlotId = (typeof SLOT_IDS)[number];

const guard =
  <T extends string>(ids: readonly T[]) =>
  (value: unknown): value is T =>
    typeof value === 'string' && (ids as readonly string[]).includes(value);

export const isPerson = guard(PERSON_IDS);
export const isEvent = guard(EVENT_IDS);
export const isRole = guard(ROLE_IDS);
export const isSlot = guard(SLOT_IDS);

// ---------- People ----------

interface Track {
  committed: number;
  attended: number;
  onTime: number;
  released: number;
}

export interface Person {
  id: PersonId;
  name: string;
  blurb: string;
  daysWaiting: number;
  skills: string[];
  leadExperience: boolean;
  /** Reliability before this demo starts. `attended` matches the person's past records below. */
  track: Track;
  memberNo: string;
}

export const PEOPLE: Record<PersonId, Person> = {
  maya: {
    id: 'maya',
    name: 'Maya Patel',
    blurb: 'Newcomer',
    daysWaiting: 28,
    skills: ['Guest welcome'],
    leadExperience: false,
    track: { committed: 0, attended: 0, onTime: 0, released: 0 },
    memberNo: '0428',
  },
  alex: {
    id: 'alex',
    name: 'Alex Chen',
    blurb: 'Check-in lead',
    daysWaiting: 6,
    skills: ['Team coordination', 'Guest welcome'],
    leadExperience: true,
    track: { committed: 5, attended: 5, onTime: 5, released: 0 },
    memberNo: '0107',
  },
  sam: {
    id: 'sam',
    name: 'Sam Nguyen',
    blurb: 'Newcomer',
    daysWaiting: 12,
    skills: ['Guest welcome'],
    leadExperience: false,
    track: { committed: 0, attended: 0, onTime: 0, released: 0 },
    memberNo: '0431',
  },
  ellie: {
    id: 'ellie',
    name: 'Ellie Martin',
    blurb: 'Returning',
    daysWaiting: 21,
    skills: ['Event operations'],
    leadExperience: false,
    track: { committed: 4, attended: 3, onTime: 3, released: 1 },
    memberNo: '0215',
  },
  jordan: {
    id: 'jordan',
    name: 'Jordan Lee',
    blurb: 'Returning',
    daysWaiting: 9,
    skills: ['Event operations', 'Guest welcome'],
    leadExperience: false,
    track: { committed: 5, attended: 2, onTime: 1, released: 1 },
    memberNo: '0302',
  },
  aria: {
    id: 'aria',
    name: 'Aria Wilson',
    blurb: 'Returning',
    daysWaiting: 15,
    skills: ['Event operations'],
    leadExperience: false,
    track: { committed: 4, attended: 4, onTime: 3, released: 0 },
    memberNo: '0188',
  },
};

// ---------- Events ----------

export const SLOTS: Record<SlotId, { label: string }> = {
  setup: { label: 'Setup' },
  main: { label: 'Main event' },
  packdown: { label: 'Pack-down' },
};

export interface EventInfo {
  id: EventId;
  name: string;
  host: string;
  /** ISO date, or null when the organiser's own listing is the only source for it. */
  date: string | null;
  /** Present for real listings: the roster is a demo and this is the official page. */
  listingUrl?: string;
  /** Times are 24-hour HH:mm, local to the venue. */
  meetTime: string;
  checkIn: string;
  floor: string;
  hours: number;
  slots: Record<SlotId, { startTime: string; endTime: string }>;
}

export const EVENTS: Record<EventId, EventInfo> = {
  'ai-night': {
    id: 'ai-night',
    name: 'Community AI Night',
    host: 'MLAI',
    date: '2026-12-17',
    meetTime: '17:15',
    checkIn: 'Front desk, Level 2 foyer',
    floor: 'Main hall, by the stage door',
    hours: 4,
    slots: {
      setup: { startTime: '17:00', endTime: '18:00' },
      main: { startTime: '18:00', endTime: '20:30' },
      packdown: { startTime: '20:30', endTime: '21:00' },
    },
  },
  'skills-workshop': {
    id: 'skills-workshop',
    name: 'AI Skills Workshop',
    host: 'MLAI',
    date: '2027-01-16',
    meetTime: '09:00',
    checkIn: 'Ground floor reception',
    floor: 'Workshop room B',
    hours: 5,
    slots: {
      setup: { startTime: '08:45', endTime: '09:30' },
      main: { startTime: '09:30', endTime: '13:00' },
      packdown: { startTime: '13:00', endTime: '13:45' },
    },
  },
  'sydney-festival': {
    id: 'sydney-festival',
    name: 'Sydney Festival',
    host: 'Sydney Festival',
    date: null,
    listingUrl: 'https://www.sydneyfestival.org.au/',
    meetTime: '16:30',
    checkIn: 'Volunteer tent, venue entrance',
    floor: 'Audience foyer',
    hours: 5,
    slots: {
      setup: { startTime: '16:15', endTime: '17:30' },
      main: { startTime: '17:30', endTime: '20:30' },
      packdown: { startTime: '20:30', endTime: '21:15' },
    },
  },
  'vivid-sydney': {
    id: 'vivid-sydney',
    name: 'Vivid Sydney',
    host: 'Vivid Sydney',
    date: null,
    listingUrl: 'https://www.vividsydney.com/',
    meetTime: '17:00',
    checkIn: 'Volunteer hub, information booth',
    floor: 'Light walk, marshal point 3',
    hours: 5,
    slots: {
      setup: { startTime: '16:45', endTime: '18:00' },
      main: { startTime: '18:00', endTime: '21:00' },
      packdown: { startTime: '21:00', endTime: '21:45' },
    },
  },
  city2surf: {
    id: 'city2surf',
    name: 'City2Surf',
    host: 'City2Surf',
    date: null,
    listingUrl: 'https://city2surf.com.au/',
    meetTime: '06:00',
    checkIn: 'Bib collection marquee',
    floor: 'Start-line corral C',
    hours: 6,
    slots: {
      setup: { startTime: '05:45', endTime: '07:00' },
      main: { startTime: '07:00', endTime: '11:00' },
      packdown: { startTime: '11:00', endTime: '11:45' },
    },
  },
};

// ---------- Roles ----------

type RoleGroup = 'Check-in' | 'Floor';

export interface Role {
  id: RoleId;
  title: string;
  group: RoleGroup;
  skill: string;
  summary: string;
  gate: Gate;
  requirement: string;
  duties: [string, string, string];
}

export const ROLES: Record<RoleId, Role> = {
  lead: {
    id: 'lead',
    title: 'Check-in lead',
    group: 'Check-in',
    skill: 'Team coordination',
    summary: 'Run the front desk, keep the queue moving and look after the check-in buddy.',
    gate: 'lead-experience',
    requirement: 'Needs lead experience',
    duties: [
      'Open the check-in desk and test the guest list before doors.',
      'Pair up with the check-in buddy and show them the ropes.',
      'Escalate access or safety issues to the organiser.',
    ],
  },
  buddy: {
    id: 'buddy',
    title: 'Check-in buddy',
    group: 'Check-in',
    skill: 'Guest welcome',
    summary: 'A supported first shift: greet guests and hand out name tags alongside the lead.',
    gate: 'first-timer',
    requirement: 'Reserved for first-time volunteers',
    duties: [
      'Greet every guest and find their name on the list.',
      'Hand out name tags and point people to the main room.',
      'Ask the check-in lead whenever you are unsure.',
    ],
  },
  floor: {
    id: 'floor',
    title: 'Event floor support',
    group: 'Floor',
    skill: 'Event operations',
    summary: 'Keep the room running: seating, microphones, catering and a tidy pack-down.',
    gate: 'open',
    requirement: 'Open to all volunteers',
    duties: [
      'Set out chairs and signage, and keep walkways clear.',
      'Run the roaming microphone during Q&A.',
      'Help guests find seats, water and the bathrooms.',
    ],
  },
};

/** Where a role meets, for a given event. */
export const meetingPlace = (event: EventInfo, role: Role): string =>
  role.group === 'Check-in' ? event.checkIn : event.floor;

// ---------- Task requests (a volunteer's application) ----------

export interface TaskRequest {
  role: RoleId;
  slots: SlotId[];
  briefingAck: true;
}

/** Everyone except Maya has already applied, so the organiser view is populated from the start. */
export const SEED_REQUESTS: Partial<Record<PersonId, TaskRequest>> = {
  alex: { role: 'lead', slots: ['setup', 'main', 'packdown'], briefingAck: true },
  sam: { role: 'buddy', slots: ['main'], briefingAck: true },
  ellie: { role: 'floor', slots: ['main', 'packdown'], briefingAck: true },
  jordan: { role: 'floor', slots: ['setup', 'main', 'packdown'], briefingAck: true },
  aria: { role: 'floor', slots: ['setup', 'main', 'packdown'], briefingAck: true },
};

// ---------- Points, tiers, badges ----------

export const POINTS = { completion: 20, onTime: 10, mentored: 10, feedback: 5 } as const;

export const pointsFor = (r: { onTime: boolean; mentored: boolean; feedback: boolean }): number =>
  POINTS.completion +
  (r.onTime ? POINTS.onTime : 0) +
  (r.mentored ? POINTS.mentored : 0) +
  (r.feedback ? POINTS.feedback : 0);

export const TIERS = [
  { name: 'Bronze', at: 20 },
  { name: 'Silver', at: 60 },
  { name: 'Gold', at: 110 },
] as const;

export const BADGES = [
  { id: 'first-shift', name: 'First Shift', how: 'Complete one verified shift.' },
  { id: 'on-the-dot', name: 'On the Dot', how: 'Arrive on time for two verified shifts.' },
  { id: 'newcomer-ally', name: 'Newcomer Ally', how: 'Help a newcomer during a shift.' },
  { id: 'briefing-ace', name: 'Briefing Ace', how: 'Score 3/3 first try in a briefing game.' },
] as const;
export type BadgeId = (typeof BADGES)[number]['id'];

// ---------- Past events (verified records for returning volunteers) ----------

export interface SeedRecord {
  person: PersonId;
  eventName: string;
  date: string;
  role: RoleId;
  hours: number;
  onTime: boolean;
  mentored: boolean;
  feedback: boolean;
}

const PAST = {
  hack: { eventName: 'MLAI Winter Hack Night', date: '12 Jun 2026', hours: 4 },
  papers: { eventName: 'Paper Reading Club', date: '9 Jul 2026', hours: 2 },
  clinic: { eventName: 'Prompt Engineering Clinic', date: '6 Aug 2026', hours: 3 },
  demo: { eventName: 'Founders Demo Day', date: '17 Sep 2026', hours: 5 },
  study: { eventName: 'LLM Study Group', date: '22 Oct 2026', hours: 2 },
} as const;

const past = (
  person: PersonId,
  event: keyof typeof PAST,
  role: RoleId,
  flags: { onTime?: boolean; mentored?: boolean; feedback?: boolean } = {},
): SeedRecord => ({
  person,
  ...PAST[event],
  role,
  onTime: flags.onTime ?? true,
  mentored: flags.mentored ?? false,
  feedback: flags.feedback ?? false,
});

export const SEED_RECORDS: SeedRecord[] = [
  past('alex', 'hack', 'buddy', { feedback: true }),
  past('alex', 'papers', 'floor'),
  past('alex', 'clinic', 'lead', { mentored: true, feedback: true }),
  past('alex', 'demo', 'lead', { mentored: true }),
  past('alex', 'study', 'lead', { feedback: true }),
  past('ellie', 'hack', 'buddy'),
  past('ellie', 'clinic', 'floor'),
  past('ellie', 'demo', 'floor', { feedback: true }),
  past('jordan', 'papers', 'buddy'),
  past('jordan', 'study', 'floor', { onTime: false }),
  past('aria', 'hack', 'buddy'),
  past('aria', 'papers', 'floor', { feedback: true }),
  past('aria', 'demo', 'floor', { onTime: false, mentored: true }),
  past('aria', 'study', 'floor', { feedback: true }),
];

/** First-try briefing scores (out of 3) from past events. */
export const SEED_GAMES: { person: PersonId; eventName: string; role: RoleId; score: number }[] = [
  { person: 'alex', eventName: PAST.clinic.eventName, role: 'lead', score: 3 },
  { person: 'alex', eventName: PAST.demo.eventName, role: 'lead', score: 3 },
  { person: 'ellie', eventName: PAST.demo.eventName, role: 'floor', score: 2 },
  { person: 'jordan', eventName: PAST.study.eventName, role: 'floor', score: 1 },
  { person: 'aria', eventName: PAST.demo.eventName, role: 'floor', score: 3 },
  { person: 'aria', eventName: PAST.study.eventName, role: 'floor', score: 2 },
];

// ---------- Selection criteria ----------

export interface Criterion {
  id: CriterionId;
  label: string;
  help: string;
}

export const CRITERIA: Record<CriterionId, Criterion> = {
  reliability: {
    id: 'reliability',
    label: 'Reliability',
    help: 'Show-up rate, punctuality and how rarely they release a spot. No history scores 60.',
  },
  experience: {
    id: 'experience',
    label: 'Experience',
    help: 'Verified events done, capped at five.',
  },
  fit: {
    id: 'fit',
    label: 'Role fit',
    help: 'They chose this task (or one in the same group) and have its skill.',
  },
  availability: {
    id: 'availability',
    label: 'Availability',
    help: 'Windows covered out of three, halved if the main event is missing.',
  },
  briefing: {
    id: 'briefing',
    label: 'Briefing readiness',
    help: 'Average first-try briefing game score. No games scores 50.',
  },
  fairness: {
    id: 'fairness',
    label: 'Fair access',
    help: 'Days waiting for a shift, capped at 30.',
  },
};

// ---------- Briefing game ----------

export interface Scenario {
  prompt: string;
  options: [string, string, string];
  answer: 0 | 1 | 2;
  /** Shown after a wrong answer (as a nudge) and after the right one (as the takeaway). */
  coaching: string;
}

export const SCENARIOS: Record<RoleId, [Scenario, Scenario, Scenario]> = {
  lead: [
    {
      prompt: 'Ten minutes before doors, the guest list will not load on the check-in tablet. What do you do first?',
      options: [
        'Hold the doors until the tablet is fixed.',
        'Switch to the printed backup list and tell the organiser.',
        'Let everyone in without checking names.',
      ],
      answer: 1,
      coaching:
        'Keep the queue moving with the backup list, and make sure the organiser knows so the count stays accurate.',
    },
    {
      prompt: 'Your check-in buddy is on their first shift and has gone quiet as the queue grows. What helps most?',
      options: [
        'Take over the desk and ask them to watch.',
        'Give them one clear job, such as name tags, and check in with them every few minutes.',
        'Leave them to find their feet.',
      ],
      answer: 1,
      coaching: 'One clear job plus regular check-ins builds confidence. A buddy shift is meant to be supported.',
    },
    {
      prompt: 'A guest says they need step-free access to the main room. What is your move?',
      options: [
        'Point towards the stairs and say there may be a lift somewhere.',
        'Ask them to wait until the queue is clear.',
        'Walk them to the accessible route, or hand over to the organiser if you cannot leave the desk.',
      ],
      answer: 2,
      coaching: 'Access needs are handled straight away and in person. Escalate to the organiser rather than guessing.',
    },
  ],
  buddy: [
    {
      prompt: 'A guest gives a name you cannot find on the list. What do you do?',
      options: [
        'Tell them they cannot come in.',
        'Ask the check-in lead to help while you greet the next guest.',
        'Wave them through so the queue keeps moving.',
      ],
      answer: 1,
      coaching: 'You never have to decide alone. The lead handles list problems so you can keep welcoming people.',
    },
    {
      prompt: 'You are running ten minutes behind on the way to your shift. What is the right call?',
      options: [
        'Flag "running late" in the app so the lead can cover the desk.',
        'Say nothing and hurry.',
        'Release your spot straight away.',
      ],
      answer: 0,
      coaching: 'A quick heads-up lets the team plan. Releasing is for when you cannot make it at all.',
    },
    {
      prompt: 'A guest asks where the bathrooms are and you are not sure. What do you say?',
      options: [
        'Guess and point down the corridor.',
        'Say you are new and cannot help.',
        '"Let me find out for you", then ask the lead or check the venue map.',
      ],
      answer: 2,
      coaching: 'Not knowing is fine. Finding out is the job, and a wrong guess sends someone the wrong way.',
    },
  ],
  floor: [
    {
      prompt: 'During Q&A, three hands go up at once. How do you run the roaming microphone?',
      options: [
        'Hand it to the nearest person and let the room pass it around.',
        "Follow the MC's order and carry the microphone to each speaker yourself.",
        'Hold on to it until the MC comes to collect it.',
      ],
      answer: 1,
      coaching: 'The MC sets the order and you keep hold of the microphone, so questions stay short and audible.',
    },
    {
      prompt: 'Someone spills a drink in the main walkway mid-talk. What do you do first?',
      options: [
        'Wait for the break so you do not interrupt.',
        'Go and find the venue cleaner.',
        'Stand by the spill or mark it, then get it cleaned up.',
      ],
      answer: 2,
      coaching: 'Stop anyone slipping first, then deal with the clean-up. Safety comes before a quiet room.',
    },
    {
      prompt: 'The room is at capacity and more guests are arriving. What is your move?',
      options: [
        'Tell the organiser and guide guests to the overflow area.',
        'Squeeze extra chairs into the aisles.',
        'Turn people away at the door.',
      ],
      answer: 0,
      coaching:
        'Aisles stay clear for safety. Capacity calls belong to the organiser, and overflow keeps people included.',
    },
  ],
};
