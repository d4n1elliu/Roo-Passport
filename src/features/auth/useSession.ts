import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import type { User } from '../../api/schemas/session';
import { createSession, deleteSession, getSessionUser } from '../../api/session';
import { clearToken, readToken, saveToken } from '../../api/token';

const SESSION_KEY = queryKeys.session;

/** Whatever was loaded for one account must not be shown to the next person who signs in on this browser. */
function forgetEverythingButTheSession(queryClient: QueryClient): void {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== SESSION_KEY[0] });
}

/** Without a saved token there is nobody to look up, so the request is skipped. */
const loadSessionUser = (): Promise<User | null> => (readToken() === null ? Promise.resolve(null) : getSessionUser());

/** The signed-in user. `data` is null when nobody is signed in. */
export const useSession = () => useQuery({ queryKey: SESSION_KEY, queryFn: loadSessionUser, staleTime: Infinity });

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSession,
    onSuccess: ({ token, user }) => {
      saveToken(token);
      forgetEverythingButTheSession(queryClient);
      queryClient.setQueryData(SESSION_KEY, user);
    },
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSession,
    // The visitor is signed out locally even if the request fails, so a network problem cannot trap them.
    onSettled: () => {
      clearToken();
      forgetEverythingButTheSession(queryClient);
      queryClient.setQueryData(SESSION_KEY, null);
    },
  });
}
