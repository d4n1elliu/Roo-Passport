import type { BadgeId } from '../../rules/badges';

export const BADGE_TEXT: Record<BadgeId, { name: string; how: string }> = {
  'first-shift': { name: 'First Shift', how: 'Complete one verified shift.' },
  'on-the-dot': { name: 'On the Dot', how: 'Arrive on time for two verified shifts.' },
  'newcomer-ally': { name: 'Newcomer Ally', how: 'Help a newcomer during a shift.' },
  'briefing-ace': { name: 'Briefing Ace', how: 'Get every question right first try in a briefing quiz.' },
};
