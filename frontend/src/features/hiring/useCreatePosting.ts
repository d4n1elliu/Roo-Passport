import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPosting } from '../../api/postings';
import { queryKeys } from '../../api/queryKeys';
import type { PostingSummary } from '../../api/schemas/posting';

/** Creates a posting, then reloads the list of postings before `onCreated` runs, so the new one can be chosen. */
export function useCreatePosting(onCreated: (posting: PostingSummary) => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPosting,
    onSuccess: async (posting) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.roleTemplates });
      await queryClient.invalidateQueries({ queryKey: queryKeys.postingList });
      onCreated(posting);
    },
  });
}
