import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(12).max(128), // the cap limits abuse with huge inputs
});

export const loginSchema = registerSchema.pick({ email: true }).extend({
  password: z.string().min(1).max(128),
});
