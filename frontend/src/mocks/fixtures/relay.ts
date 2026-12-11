import type { Briefing } from '../../api/schemas/briefing';
import { AI_ENGINEER_SYDNEY, CHECK_IN, FLOOR } from './postings';

interface RelayException {
  /** Something that goes wrong on shift and should be taken to the lead. */
  label: string;
  feedback: string;
}

/** The Skills Relay's "ask the lead" situation for each seed role. */
export const RELAY_EXCEPTIONS: Partial<Record<string, RelayException>> = {
  [CHECK_IN]: {
    label: 'Guest missing from the list',
    feedback: 'Ask the organiser or check-in lead to verify the booking.',
  },
  [FLOOR]: {
    label: 'Walkway blocked',
    feedback: 'Notify the floor lead and keep the route clear if it is safe.',
  },
};

/** Used for a role an organiser created by hand, which has no situation of its own. */
export const GENERIC_EXCEPTION: RelayException = {
  label: 'Something unexpected comes up',
  feedback: 'Ask the organiser or your role lead before acting on your own.',
};

type PublishedRelay = Pick<Briefing, 'relay' | 'relayIntro' | 'relayLinks'>;

/**
 * Relays written from an event's published programme, by posting. They replace the relay built from the roster
 * for the roles that work the registration desk. Times and speakers are the organiser's, as published on
 * 11 December 2026; the guests are made up.
 */
export const PUBLISHED_RELAYS: Partial<Record<string, PublishedRelay>> = {
  [AI_ENGINEER_SYDNEY]: {
    relayIntro: 'Set up the opening timeline and route guests using the real conference programme.',
    relayLinks: [
      { label: 'Official programme', url: 'https://webdirections.org/ai-engineer/schedule/?schedule_view=list' },
      { label: 'Pass types', url: 'https://register.webdirections.org/ai-engineer-sydney-2026' },
    ],
    relay: [
      {
        id: 'timeline',
        title: 'Build the opening timeline',
        instruction: 'Put each event card into its published time slot.',
        destinations: [
          { id: 'doors', label: '8:00 am' },
          { id: 'welcome', label: '9:30 am' },
          { id: 'keynote', label: '9:35 am' },
        ],
        cards: [
          {
            id: 'keynote',
            label: 'First keynote',
            detail: 'AI Systems Engineering · Shawn Wang',
            destination: 'keynote',
            feedback: 'The first keynote starts five minutes after the welcome.',
          },
          {
            id: 'badge',
            label: 'Doors and badges',
            detail: 'Registration and badge collection',
            destination: 'doors',
            feedback: 'The official programme opens registration at 8:00 am.',
          },
          {
            id: 'welcome',
            label: 'Conference welcome',
            detail: 'Opening remarks · John Allsopp',
            destination: 'welcome',
            feedback: 'The conference welcome starts at 9:30 am.',
          },
        ],
      },
      {
        id: 'desk',
        title: 'Run the registration desk',
        instruction: 'Route each simulated guest to the right next step.',
        destinations: [
          { id: 'registration', label: 'Registration desk' },
          { id: 'conference', label: 'Opening programme' },
          { id: 'workshop', label: 'Workshop day · 9 Dec' },
        ],
        cards: [
          {
            id: 'arriving',
            label: 'Unbadged attendee',
            detail: '“I’ve just arrived. Where do I collect my badge?”',
            destination: 'registration',
            feedback: 'The published programme identifies registration as the place to collect badges.',
          },
          {
            id: 'session',
            label: 'Conference attendee',
            detail: '“I have my badge. Where do I find the 9:30 welcome?”',
            destination: 'conference',
            feedback: 'Use the opening programme to direct attendees to the welcome.',
          },
          {
            id: 'workshop',
            label: 'Workshop-only attendee',
            detail: '“Does my workshop pass say Monday or Wednesday?”',
            destination: 'workshop',
            feedback: 'The separate workshop day is Wednesday 9 December.',
          },
        ],
      },
    ],
  },
};

export const PRACTICE_INTRO = 'Practise the tasks on your role card.';
