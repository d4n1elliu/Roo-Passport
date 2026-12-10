import { useUser } from '../features/auth';
import { isPerson, type PersonId } from './data';

/** The signed-in volunteer as a key into the saved demo roster. */
export function useVolunteerId(): PersonId {
  const { id } = useUser();
  if (!isPerson(id)) throw new Error('This page needs a volunteer account.');
  return id;
}
