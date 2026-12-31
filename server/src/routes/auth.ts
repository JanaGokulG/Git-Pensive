import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { deletePat, getAuthStatus, savePat } from '../services/githubSync.js';
import { AppError } from '../utils/errors.js';

const saveTokenSchema = z.object({
  token: z.string().min(1, 'Personal Access Token is required'),
});

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/auth/status', async () => {
    return getAuthStatus();
  });

  app.put('/api/auth/token', async (req) => {
    const parsed = saveTokenSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Invalid token payload',
        400,
        parsed.error.issues[0]?.message
      );
    }
    return savePat(parsed.data.token);
  });

  app.delete('/api/auth/token', async () => {
    await deletePat();
    return { ok: true };
  });
}

