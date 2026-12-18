/** Posting keys share a prefix, so one invalidation refreshes everything known about that posting. */
export const queryKeys = {
  session: ['session'] as const,
  postings: ['postings'] as const,
  postingList: ['postings', 'list'] as const,
  posting: (postingId: string) => ['postings', postingId] as const,
  postingDetail: (postingId: string) => ['postings', postingId, 'detail'] as const,
  participation: (postingId: string) => ['postings', postingId, 'participation'] as const,
  roster: (postingId: string) => ['postings', postingId, 'roster'] as const,
  weights: (postingId: string) => ['postings', postingId, 'weights'] as const,
  eventMetrics: (postingId: string) => ['postings', postingId, 'metrics'] as const,
  leaderboard: (postingId: string, scoreAgainst: string | null) =>
    ['postings', postingId, 'leaderboard', scoreAgainst] as const,
  roleTemplates: ['role-templates'] as const,
  briefing: (shiftId: string) => ['shifts', shiftId, 'briefing'] as const,
  myMetrics: ['volunteers', 'me', 'metrics'] as const,
  myPassport: ['volunteers', 'me', 'passport'] as const,
  standings: ['volunteers', 'standings'] as const,
  mission: ['demo', 'mission'] as const,
  assistant: ['assistant'] as const,
};
