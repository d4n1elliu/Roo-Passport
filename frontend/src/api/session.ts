import { z } from 'zod';
import { ApiError, HTTP_UNAUTHORIZED, del, get, post } from './client';
import {
  DemoAccountSchema,
  SessionSchema,
  UserSchema,
  type Credentials,
  type DemoAccount,
  type Session,
  type User,
} from './schemas/session';

export const SESSION_PATH = '/auth/session';
export const DEMO_ACCOUNTS_PATH = '/auth/demo-accounts';

export const createSession = (credentials: Credentials): Promise<Session> =>
  post(SESSION_PATH, credentials, SessionSchema);

/** The signed-in user, or null when the token is missing, expired or unknown to the API. */
export async function getSessionUser(): Promise<User | null> {
  try {
    return await get(SESSION_PATH, UserSchema);
  } catch (error) {
    if (error instanceof ApiError && error.status === HTTP_UNAUTHORIZED) return null;
    throw error;
  }
}

export const deleteSession = (): Promise<void> => del(SESSION_PATH);

export const listDemoAccounts = (): Promise<DemoAccount[]> => get(DEMO_ACCOUNTS_PATH, z.array(DemoAccountSchema));
