import { z } from 'zod';
import { email } from '../../../common/schemas/email.schema.js';

export const signUpSchema = z.object({
  email,
  password: z.string().min(12).max(128),
});

export type SignUp = z.infer<typeof signUpSchema>;
