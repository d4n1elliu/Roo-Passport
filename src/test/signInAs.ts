import type { User } from '../api/schemas/session';
import { saveToken } from '../api/token';
import { mockTokenFor } from '../mocks/handlers/session';

/** Starts a test already signed in as one of the demo accounts. */
export function signInAs(userId: User['id']): void {
  saveToken(mockTokenFor(userId));
}
