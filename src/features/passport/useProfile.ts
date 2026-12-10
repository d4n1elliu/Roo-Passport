import { useMutation, useQueryClient } from '@tanstack/react-query';
import { recordPracticeRun, saveMyProfile } from '../../api/volunteers';
import { queryKeys } from '../../api/queryKeys';
import { useAnnounce } from '../../shared/announcer';

export function useSaveProfile(onSaved: () => void) {
  const queryClient = useQueryClient();
  const announce = useAnnounce();
  return useMutation({
    mutationFn: saveMyProfile,
    onSuccess: async () => {
      // The name appears on rosters, standings and the sign-in details, so everything loaded is refreshed.
      await queryClient.invalidateQueries();
      announce('Your Volunteer Passport was saved.');
      onSaved();
    },
  });
}

/** Saves a finished practice run. A failure is not announced: the run was only practice and the result is on screen. */
export function useRecordPractice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: recordPracticeRun,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.myPassport }),
  });
}
