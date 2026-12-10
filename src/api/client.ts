import type { z } from 'zod';
import { API_BASE_URL } from '../config';
import { ProblemSchema } from './schemas/problem';

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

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

/** GETs a path under the API base URL and checks the response against its schema before returning it. */
export async function get<Schema extends z.ZodType>(path: string, schema: Schema): Promise<z.infer<Schema>> {
  const response = await fetch(`${API_BASE_URL}${path}`, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw await toApiError(response);
  return schema.parse(await response.json());
}
