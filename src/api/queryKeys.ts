/** Posting keys share a prefix, so one invalidation refreshes everything known about that posting. */
export const queryKeys = {
  postings: ['postings'] as const,
  posting: (postingId: string) => ['postings', postingId] as const,
  postingDetail: (postingId: string) => ['postings', postingId, 'detail'] as const,
  participation: (postingId: string) => ['postings', postingId, 'participation'] as const,
  myMetrics: ['volunteers', 'me', 'metrics'] as const,
};
