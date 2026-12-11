import { useQuery } from '@tanstack/react-query';
import { getParticipation, getPosting } from '../../api/postings';
import { queryKeys } from '../../api/queryKeys';

export const usePosting = (postingId: string) =>
  useQuery({ queryKey: queryKeys.postingDetail(postingId), queryFn: () => getPosting(postingId) });

/** Where the signed-in volunteer stands with this posting: applied, offered a shift, or released. */
export const useParticipation = (postingId: string) =>
  useQuery({ queryKey: queryKeys.participation(postingId), queryFn: () => getParticipation(postingId) });
