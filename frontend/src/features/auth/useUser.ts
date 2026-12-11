import { createContext, use } from 'react';
import type { User } from '../../api/schemas/session';

/**
 * The signed-in user for everything behind the sign-in guard. The guard provides it, so pages keep a user for as
 * long as they are on screen, including the moment between signing out and leaving the page.
 */
export const UserContext = createContext<User | null>(null);

export function useUser(): User {
  const user = use(UserContext);
  if (!user) throw new Error('useUser must be used behind the sign-in guard.');
  return user;
}
