import type { User } from '../api/schemas/session';
import { saveToken } from '../api/token';
import { mockTokenFor } from '../mocks/auth';

export function signInAs(userId: User['id']): void {
  saveToken(mockTokenFor(userId));
}
