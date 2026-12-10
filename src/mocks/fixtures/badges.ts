import type { BadgeId } from '../../rules/badges';

export const BADGE_TEXT: Record<BadgeId, { name: string; icon: string; how: string }> = {
  'first-shift': { name: 'First Shift', icon: '✦', how: 'Complete your first verified shift.' },
  'reliable-volunteer': { name: 'Reliable Volunteer', icon: '✓', how: 'Arrive on time for three verified shifts.' },
  'newcomer-mentor': { name: 'Newcomer Mentor', icon: '↗', how: 'Help a newcomer on a verified shift.' },
  'event-hero': { name: 'Event Hero', icon: '★', how: 'Receive positive organiser feedback on two verified shifts.' },
  'briefing-ace': { name: 'Briefing Ace', icon: '◆', how: 'Get every question right first try in a briefing quiz.' },
};
