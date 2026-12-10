import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import { checkInByPass } from '../../api/selection';
import { useAnnounce } from '../../shared/announcer';

/** Checks a volunteer in from the code on their pass, announces who it was, and refreshes the roster. */
export function useCheckIn(postingId: string) {
  const queryClient = useQueryClient();
  const announce = useAnnounce();

  return useMutation({
    mutationFn: (passCode: string) => checkInByPass(postingId, { passCode }),
    onSuccess: ({ volunteerName, taskTitle }) => {
      announce(`${volunteerName} is checked in for ${taskTitle}.`);
      return queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) });
    },
    onError: (error) => {
      announce(error.message);
    },
  });
}
