import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import type { IntakeInput } from '../../api/schemas/intake';
import { addScannedApplicant, lookUpPassport } from '../../api/selection';
import { useAnnounce } from '../../shared/announcer';

/** Finds the volunteer behind a personal Passport code. Its result is the profile to review before adding them. */
export function usePassportLookup(postingId: string) {
  const announce = useAnnounce();

  return useMutation({
    mutationFn: (passportCode: string) => lookUpPassport(postingId, passportCode),
    onSuccess: () => {
      announce('Passport found. Review the profile below.');
    },
    onError: (error) => {
      announce(error.message);
    },
  });
}

export function useAddScannedApplicant(postingId: string, onAdded: () => void) {
  const queryClient = useQueryClient();
  const announce = useAnnounce();

  return useMutation({
    mutationFn: (input: IntakeInput) => addScannedApplicant(postingId, input),
    onSuccess: async ({ volunteerName }) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) });
      announce(`${volunteerName} was added to the applicant list.`);
      onAdded();
    },
  });
}
