import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from '../../api/schemas/session';
import { createSession, deleteSession, getSessionUser } from '../../api/session';
import { clearToken, readToken, saveToken } from '../../api/token';

const SESSION_KEY = ['session'];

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
      queryClient.setQueryData(SESSION_KEY, null);
    },
  });
}
