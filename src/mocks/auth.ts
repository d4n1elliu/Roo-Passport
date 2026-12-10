import { HttpResponse } from 'msw/http';
import type { User } from '../api/schemas/session';
import { ACCOUNTS, type Account } from './fixtures/accounts';
import { isPerson, type PersonId } from './fixtures/people';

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

const problem = (status: number, title: string, detail: string) =>
  HttpResponse.json({ title, status, detail }, { status });

export const unauthorized = (detail = 'Sign in to continue.') => problem(401, 'Not signed in', detail);

export const forbidden = () => problem(403, 'Not allowed', 'Your account cannot do this.');

export const notFound = (what: string) => problem(404, 'Not found', `That ${what} does not exist.`);

export const invalid = (detail: string) => problem(400, 'Invalid request', detail);

export const conflict = (detail: string) => problem(409, 'Not possible right now', detail);

/** The signed-in volunteer as a key into the saved roster, or null for anyone else. */
export function volunteerFor(request: Request): PersonId | null {
  const account = accountFor(request);
  return account?.role === 'volunteer' && isPerson(account.id) ? account.id : null;
}

export const isOrganiser = (request: Request): boolean => accountFor(request)?.role === 'organiser';
