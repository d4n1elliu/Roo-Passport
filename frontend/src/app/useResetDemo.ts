import { useMutation, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/react-query';
import { resetDemoData } from '../api/demo';
import { listPostings } from '../api/postings';
import { queryKeys } from '../api/queryKeys';
import { useAnnounce } from '../shared/announcer';

const [SESSION] = queryKeys.session;
const [POSTINGS, LIST] = queryKeys.postingList;

const isPostingList = (key: QueryKey): boolean => key[0] === POSTINGS && key[1] === LIST;

/**
 * A reset can give every posting a new id. The list is loaded first and what is held for postings that are gone is
 * dropped, so nothing is asked for again under an id that no longer exists.
 */
async function reloadEverything(queryClient: QueryClient): Promise<void> {
  const postings = await queryClient.query({ queryKey: queryKeys.postingList, queryFn: listPostings });
  const current = new Set<unknown>(postings.map((posting) => posting.id));

  queryClient.removeQueries({
    predicate: ({ queryKey }) => queryKey[0] === POSTINGS && !isPostingList(queryKey) && !current.has(queryKey[1]),
  });
  await queryClient.invalidateQueries({
    predicate: ({ queryKey }) => queryKey[0] !== SESSION && !isPostingList(queryKey),
  });
}

/** Puts the demo back to its starting roster and reloads everything on screen. The session is kept. */
export function useResetDemo() {
  const queryClient = useQueryClient();
  const announce = useAnnounce();

  return useMutation({
    mutationFn: resetDemoData,
    onSuccess: () => {
      announce('Demo reset. Everything is back to the starting roster.');
      return reloadEverything(queryClient);
    },
    onError: (error) => {
      announce(error.message);
    },
  });
}
