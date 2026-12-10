import { z } from 'zod';

export const CredentialsSchema = z.object({
  email: z.email('Enter a valid email address, such as name@example.org.'),
  password: z.string().min(1, 'Enter your password.'),
});

export type Credentials = z.infer<typeof CredentialsSchema>;

export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.enum(['volunteer', 'organiser']),
});

export type User = z.infer<typeof UserSchema>;
export type Role = User['role'];

export const SessionSchema = z.object({
  /** Sent back as a bearer token on every later request. */
  token: z.string(),
  user: UserSchema,
});

export type Session = z.infer<typeof SessionSchema>;

/** A ready-made account offered on the sign-in screen. Only a demo or development API lists any. */
export const DemoAccountSchema = CredentialsSchema.extend({
  name: z.string(),
  role: UserSchema.shape.role,
  description: z.string(),
});

export type DemoAccount = z.infer<typeof DemoAccountSchema>;
