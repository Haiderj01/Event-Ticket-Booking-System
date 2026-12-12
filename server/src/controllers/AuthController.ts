import type { Request, Response } from 'express';

import type { AuthService } from '../services/AuthService';
import type { LoginBody, RegisterBody } from '../validators/auth';

/** HTTP adapter for authentication; contains no business rules. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const { name, email, password } = req.body as RegisterBody;
    const result = await this.authService.register({ name, email, password });

    res.status(201).json(result);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body as LoginBody;
    const result = await this.authService.login({ email, password });

    res.status(200).json(result);
  };
}
