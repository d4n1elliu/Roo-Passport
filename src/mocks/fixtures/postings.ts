import type { Gate } from '../../rules/eligibility';
import { guard } from './guard';
import type { PersonId } from './people';

export const EVENT_IDS = ['ai-night', 'skills-workshop', 'sydney-festival', 'vivid-sydney', 'city2surf'] as const;
export type EventId = (typeof EVENT_IDS)[number];
export const isEvent = guard(EVENT_IDS);

export const ROLE_IDS = ['lead', 'buddy', 'floor'] as const;
export type RoleId = (typeof ROLE_IDS)[number];
export const isRole = guard(ROLE_IDS);

export const SLOT_IDS = ['setup', 'main', 'packdown'] as const;
export type SlotId = (typeof SLOT_IDS)[number];
export const isSlot = guard(SLOT_IDS);

export const SLOTS: Record<SlotId, { label: string }> = {
  setup: { label: 'Setup' },
  main: { label: 'Main event' },
  packdown: { label: 'Pack-down' },
};

interface EventInfo {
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

type RoleGroup = 'Check-in' | 'Floor';

interface Role {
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
