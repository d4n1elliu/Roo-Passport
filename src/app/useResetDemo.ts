import { useMutation, useQueryClient } from '@tanstack/react-query';
import { resetDemoData } from '../api/demo';
import { queryKeys } from '../api/queryKeys';
import { useAnnounce } from '../shared/announcer';

/** Puts the demo back to its starting roster and reloads everything on screen. The session is kept. */
export function useResetDemo() {
  const queryClient = useQueryClient();
  const announce = useAnnounce();

  return useMutation({
    mutationFn: resetDemoData,
    onSuccess: () => {
      announce('Demo reset. Everything is back to the starting roster.');
      return queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== queryKeys.session[0] });
    },
    onError: (error) => {
      announce(error.message);
    },
  });
}
