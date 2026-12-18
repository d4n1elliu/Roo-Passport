import type { z } from 'zod';
import { API_BASE_URL } from '../config';
import { ProblemSchema } from './schemas/problem';
import { readToken } from './token';

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

export const HTTP_UNAUTHORIZED = 401;

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  const problem = ProblemSchema.safeParse(await response.json().catch(() => null));
  const message = problem.success ? (problem.data.detail ?? problem.data.title) : FALLBACK_MESSAGE;
  return new ApiError(response.status, message);
}

/** Sends a request and returns the raw response, for a caller that reads the body as it arrives. */
export async function send(method: string, path: string, body?: unknown): Promise<Response> {
  const token = readToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw await toApiError(response);
  return response;
}

export async function get<Schema extends z.ZodType>(path: string, schema: Schema): Promise<z.infer<Schema>> {
  const response = await send('GET', path);
  return schema.parse(await response.json());
}

async function write<Schema extends z.ZodType>(
  method: 'POST' | 'PUT',
  path: string,
  body: unknown,
  schema: Schema,
): Promise<z.infer<Schema>> {
  const response = await send(method, path, body);
  return schema.parse(await response.json());
}

export const post = <Schema extends z.ZodType>(path: string, body: unknown, schema: Schema) =>
  write('POST', path, body, schema);

export const put = <Schema extends z.ZodType>(path: string, body: unknown, schema: Schema) =>
  write('PUT', path, body, schema);

export async function del(path: string): Promise<void> {
  await send('DELETE', path);
}
