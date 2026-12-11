import type { Gate, RoleTemplate } from '../../api/schemas/posting';
import { DEFAULT_WEIGHTS } from '../../rules/scoring';
import type { MockApplication, MockPosting } from '../state';
import type { PersonId } from './people';
import { SCENARIOS } from './scenarios';

export const CHECK_IN = 'Check-in';
export const FLOOR = 'Floor';

export const AI_ENGINEER_SYDNEY = 'ai-engineer-sydney';

const SEED_TASK_IDS = ['lead', 'buddy', 'floor'] as const;
export type SeedTaskId = (typeof SEED_TASK_IDS)[number];

interface SeedEvent {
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
  slots: Record<'setup' | 'main' | 'packdown', { startTime: string; endTime: string }>;
}

const SEED_EVENTS: Record<string, SeedEvent> = {
  'ai-night': {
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
  [AI_ENGINEER_SYDNEY]: {
    name: 'AI Engineer Sydney 2026',
    host: 'Web Directions',
    date: '2026-12-07',
    listingUrl: 'https://webdirections.org/ai-engineer/',
    meetTime: '07:45',
    checkIn: 'Practice registration desk',
    floor: 'Practice information desk',
    hours: 2,
    slots: {
      setup: { startTime: '07:45', endTime: '08:00' },
      main: { startTime: '08:00', endTime: '09:45' },
      packdown: { startTime: '09:45', endTime: '10:00' },
    },
  },
  'sydney-festival': {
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

interface SeedTask {
  roleName: string;
  title: string;
  skill: string;
  summary: string;
  gate: Gate;
  duties: string[];
}

export const SEED_TASKS: Record<SeedTaskId, SeedTask> = {
  lead: {
    title: 'Check-in lead',
    roleName: CHECK_IN,
    skill: 'Team coordination',
    summary: 'Run the front desk and support the check-in buddy.',
    gate: 'lead-experience',
    duties: [
      'Open the check-in desk and test the guest list before doors.',
      'Pair up with the check-in buddy and show them the ropes.',
      'Escalate access or safety issues to the organiser.',
    ],
  },
  buddy: {
    title: 'Check-in buddy',
    roleName: CHECK_IN,
    skill: 'Guest welcome',
    summary: 'Greet guests and hand out name tags, with the lead beside you.',
    gate: 'first-timer',
    duties: [
      'Greet every guest and find their name on the list.',
      'Hand out name tags and point people to the main room.',
      'Ask the check-in lead whenever you are unsure.',
    ],
  },
  floor: {
    title: 'Event floor support',
    roleName: FLOOR,
    skill: 'Event operations',
    summary: 'Look after seating, microphones, catering and pack-down.',
    gate: 'open',
    duties: [
      'Set out chairs and signage, and keep walkways clear.',
      'Run the roaming microphone during Q&A.',
      'Help guests find seats, water and the bathrooms.',
    ],
  },
};

/** Everyone except Maya has already applied, so the organiser view is populated from the start. */
const SEED_APPLICATIONS: Partial<Record<PersonId, MockApplication>> = {
  alex: { taskId: 'lead', alsoTaskIds: ['floor'], slotIds: ['setup', 'main', 'packdown'] },
  sam: { taskId: 'buddy', alsoTaskIds: [], slotIds: ['main'] },
  ellie: { taskId: 'floor', alsoTaskIds: [], slotIds: ['main', 'packdown'] },
  jordan: { taskId: 'floor', alsoTaskIds: [], slotIds: ['setup', 'main', 'packdown'] },
  aria: { taskId: 'floor', alsoTaskIds: [], slotIds: ['setup', 'main', 'packdown'] },
};

/** The seed roles as templates, as if an organiser had saved them from Community AI Night. */
export const seedTemplates = (): RoleTemplate[] =>
  [
    { name: CHECK_IN, meetingPlace: SEED_EVENTS['ai-night']?.checkIn ?? '' },
    { name: FLOOR, meetingPlace: SEED_EVENTS['ai-night']?.floor ?? '' },
  ].map((role) => ({
    id: role.name.toLowerCase(),
    ...role,
    tasks: SEED_TASK_IDS.map((taskId) => SEED_TASKS[taskId])
      .filter((task) => task.roleName === role.name)
      .map(({ title, summary, skill, gate, duties }) => ({ title, summary, skill, gate, seats: 1, duties })),
  }));

/** The postings the demo starts with: every seed event offers the same three tasks, one seat each. */
export const seedPostings = (): MockPosting[] =>
  Object.entries(SEED_EVENTS).map(([id, event]) => ({
    id,
    eventName: event.name,
    host: event.host,
    date: event.date,
    listingUrl: event.listingUrl ?? null,
    meetTime: event.meetTime,
    hours: event.hours,
    slots: [
      { id: 'setup', label: 'Setup', ...event.slots.setup, isMain: false },
      { id: 'main', label: 'Main event', ...event.slots.main, isMain: true },
      { id: 'packdown', label: 'Pack-down', ...event.slots.packdown, isMain: false },
    ],
    tasks: SEED_TASK_IDS.map((taskId) => ({
      id: taskId,
      ...SEED_TASKS[taskId],
      meetingPlace: SEED_TASKS[taskId].roleName === CHECK_IN ? event.checkIn : event.floor,
      seats: 1,
      scenarios: SCENARIOS[taskId],
    })),
    weights: { ...DEFAULT_WEIGHTS },
    prioritiseFirstTimers: false,
    mlaiMembersOnly: false,
    applications: structuredClone(SEED_APPLICATIONS),
    shifts: [],
    released: [],
    noShows: [],
  }));
