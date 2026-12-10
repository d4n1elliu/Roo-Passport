import { z } from 'zod';

export const CheckInInputSchema = z.object({
  /** The code on the volunteer's event pass, as scanned or typed. Capitals and spaces around it do not matter. */
  passCode: z.string().trim().toUpperCase().min(1, 'Enter the pass code.'),
});

export const CheckInResultSchema = z.object({
  volunteerName: z.string(),
  taskTitle: z.string(),
});

export type CheckInInput = z.infer<typeof CheckInInputSchema>;
