import { http, HttpResponse } from 'msw/http';
import { CredentialsSchema, type DemoAccount, type Session, type User } from '../../api/schemas/session';
import { DEMO_ACCOUNTS_PATH, SESSION_PATH } from '../../api/session';
import { API_BASE_URL } from '../../config';
import { ACCOUNTS, type Account } from '../fixtures/accounts';

const TOKEN_PREFIX = 'mock-session:';
const BEARER_PREFIX = 'Bearer ';

/** The mock keeps no session table: the token names the account, which is enough to tell demo users apart. */
export const mockTokenFor = (userId: User['id']): string => `${TOKEN_PREFIX}${userId}`;

const toUser = ({ id, name, role }: Account): User => ({ id, name, role });

const toDemoAccount = ({ name, role, description, email, password }: Account): DemoAccount => ({
  name,
  role,
  description,
  email,
  password,
});

function accountFor(request: Request): Account | undefined {
  const header = request.headers.get('Authorization');
  if (!header?.startsWith(BEARER_PREFIX)) return undefined;
  const token = header.slice(BEARER_PREFIX.length);
  return ACCOUNTS.find((account) => mockTokenFor(account.id) === token);
}

const unauthorized = (detail: string) =>
  HttpResponse.json({ title: 'Not signed in', status: 401, detail }, { status: 401 });

export const sessionHandlers = [
  http.post(`${API_BASE_URL}${SESSION_PATH}`, async ({ request }) => {
    const credentials = CredentialsSchema.safeParse(await request.json());
    const account = credentials.success
      ? ACCOUNTS.find((a) => a.email === credentials.data.email && a.password === credentials.data.password)
      : undefined;
    if (!account) return unauthorized('That email and password do not match an account.');
    const session: Session = { token: mockTokenFor(account.id), user: toUser(account) };
    return HttpResponse.json(session, { status: 201 });
  }),

  http.get(`${API_BASE_URL}${SESSION_PATH}`, ({ request }) => {
    const account = accountFor(request);
    return account ? HttpResponse.json(toUser(account)) : unauthorized('Sign in to continue.');
  }),

  http.delete(`${API_BASE_URL}${SESSION_PATH}`, () => new HttpResponse(null, { status: 204 })),

  http.get(`${API_BASE_URL}${DEMO_ACCOUNTS_PATH}`, () => HttpResponse.json(ACCOUNTS.map(toDemoAccount))),
];
