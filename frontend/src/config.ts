import { z } from 'zod';

const EnvSchema = z.object({
  VITE_API_BASE_URL: z.string().min(1),
  VITE_API_MOCK: z.enum(['true', 'false']),
  VITE_LINKEDIN_ADD_TO_PROFILE_URL: z.union([z.url(), z.literal('')]).optional(),
});

const env = EnvSchema.safeParse(import.meta.env);
if (!env.success) {
  throw new Error('Environment settings are missing or invalid. Copy .env.example to .env and restart.');
}

export const API_BASE_URL = env.data.VITE_API_BASE_URL;
export const API_MOCK_ENABLED = env.data.VITE_API_MOCK === 'true';
/** The issuing organisation's LinkedIn Add to Profile link. null until one has been made and set. */
export const LINKEDIN_ADD_TO_PROFILE_URL =
  env.data.VITE_LINKEDIN_ADD_TO_PROFILE_URL === '' ? null : (env.data.VITE_LINKEDIN_ADD_TO_PROFILE_URL ?? null);
