import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import { completeBriefing } from '../../api/shifts';
import { useAnnounce } from '../../shared/announcer';

/** Records the result, which confirms the shift. `message` is announced once it is saved. */
export function useFinishBriefing(postingId: string, shiftId: string) {
  const queryClient = useQueryClient();
  const announce = useAnnounce();

  return useMutation({
    mutationFn: ({ score }: { score: number; message: string }) => completeBriefing(shiftId, score),
    onSuccess: (_shift, { message }) => {
      announce(message);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myPassport }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myMetrics }),
      ]);
    },
    onError: (error) => {
      announce(error.message);
    },
  });
}
