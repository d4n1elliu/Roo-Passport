import type { BadgeId } from '../../rules/badges';

export const BADGE_TEXT: Record<BadgeId, { name: string; how: string }> = {
  'first-shift': { name: 'First Shift', how: 'Complete your first verified shift.' },
  'reliable-volunteer': { name: 'Reliable Volunteer', how: 'Arrive on time for three verified shifts.' },
  'newcomer-mentor': { name: 'Newcomer Mentor', how: 'Help a newcomer on a verified shift.' },
  'event-hero': { name: 'Event Hero', how: 'Receive positive organiser feedback on two verified shifts.' },
  'briefing-ace': { name: 'Briefing Ace', how: 'Get every question right first try in a briefing quiz.' },
};
