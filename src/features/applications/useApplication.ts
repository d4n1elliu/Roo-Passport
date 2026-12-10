import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createApplication, withdrawApplication } from '../../api/postings';
import { queryKeys } from '../../api/queryKeys';
import type { ApplicationInput } from '../../api/schemas/participation';

/**
 * `onDone` runs as soon as the request succeeds, before the posting is refreshed, because the refresh replaces
 * the component that started the request.
 */
export function useApply(postingId: string, onDone: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ApplicationInput) => createApplication(postingId, input),
    onSuccess: () => {
      onDone();
      return queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) });
    },
  });
}

export function useWithdraw(postingId: string, onDone: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => withdrawApplication(postingId),
    onSuccess: () => {
      onDone();
      return queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) });
    },
  });
}
