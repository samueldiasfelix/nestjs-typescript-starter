import { z } from 'zod';
import { email } from '../../../common/schemas/email.schema.js';

export const signInSchema = z.object({
  email,
  password: z.string().min(1).max(128),
});

export type SignIn = z.infer<typeof signInSchema>;
