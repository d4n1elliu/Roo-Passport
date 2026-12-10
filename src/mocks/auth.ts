import { HttpResponse } from 'msw/http';
import type { User } from '../api/schemas/session';
import { isPerson, type PersonId } from '../lib/data';
import { ACCOUNTS, type Account } from './fixtures/accounts';

const TOKEN_PREFIX = 'mock-session:';
const BEARER_PREFIX = 'Bearer ';

/** The mock keeps no session table: the token names the account, which is enough to tell demo users apart. */
export const mockTokenFor = (userId: User['id']): string => `${TOKEN_PREFIX}${userId}`;

export function accountFor(request: Request): Account | undefined {
  const header = request.headers.get('Authorization');
  if (!header?.startsWith(BEARER_PREFIX)) return undefined;
  const token = header.slice(BEARER_PREFIX.length);
  return ACCOUNTS.find((account) => mockTokenFor(account.id) === token);
}

export const problem = (status: number, title: string, detail: string) =>
  HttpResponse.json({ title, status, detail }, { status });

export const unauthorized = (detail = 'Sign in to continue.') => problem(401, 'Not signed in', detail);

export const forbidden = () => problem(403, 'Not allowed', 'This needs a volunteer account.');

export const notFound = (what: string) => problem(404, 'Not found', `That ${what} does not exist.`);

/** The signed-in volunteer as a key into the saved roster, or null for anyone else. */
export function volunteerFor(request: Request): PersonId | null {
  const account = accountFor(request);
  return account?.role === 'volunteer' && isPerson(account.id) ? account.id : null;
}
