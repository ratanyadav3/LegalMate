import { registerSchema } from './auth.validation.js';
import * as authService from './auth.service.js';

export async function register(req, res) {

    
  //validate input using zod schema
  const input = registerSchema.parse(req.body); 
  const user = await authService.register(input);
  res.status(201).json({ user });

}
