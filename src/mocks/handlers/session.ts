import { http, HttpResponse } from 'msw/http';
import { CredentialsSchema, type DemoAccount, type Session, type User } from '../../api/schemas/session';
import { DEMO_ACCOUNTS_PATH, SESSION_PATH } from '../../api/session';
import { API_BASE_URL } from '../../config';
import { accountFor, mockTokenFor, unauthorized } from '../auth';
import { ACCOUNTS, type Account } from '../fixtures/accounts';

const toUser = ({ id, name, role }: Account): User => ({ id, name, role });

const toDemoAccount = ({ name, role, description, email, password }: Account): DemoAccount => ({
  name,
  role,
  description,
  email,
  password,
});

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
    return account ? HttpResponse.json(toUser(account)) : unauthorized();
  }),

  http.delete(`${API_BASE_URL}${SESSION_PATH}`, () => new HttpResponse(null, { status: 204 })),

  http.get(`${API_BASE_URL}${DEMO_ACCOUNTS_PATH}`, () => HttpResponse.json(ACCOUNTS.map(toDemoAccount))),
];
