import { z } from 'zod';

const EnvSchema = z.object({
  VITE_API_BASE_URL: z.string().min(1),
  VITE_API_MOCK: z.enum(['true', 'false']),
});

const env = EnvSchema.safeParse(import.meta.env);
if (!env.success) {
  throw new Error('Environment settings are missing or invalid. Copy .env.example to .env and restart.');
}

export const API_BASE_URL = env.data.VITE_API_BASE_URL;
export const API_MOCK_ENABLED = env.data.VITE_API_MOCK === 'true';
