import type { FastifyInstance } from 'fastify';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.js';
import { branches, deployments } from '../db/schema.js';
import { AppError } from '../utils/errors.js';

const createDeploymentSchema = z.object({
  environment: z.string().min(1, 'Environment name is required').max(80),
  url: z.string().url('Enter a valid URL (including https:// or http://)'),
  commitSha: z.string().optional(),
  branchName: z.string().optional(),
  status: z
    .enum(['success', 'pending', 'in_progress', 'queued', 'failure', 'error', 'inactive'])
    .default('success'),
  description: z.string().max(240).optional(),
});

export async function deploymentRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/repos/:id/deployments', async (req) => {
    const { id } = req.params as { id: string };
    const repoId = Number(id);
    if (!Number.isInteger(repoId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid repository ID', 400);
    }

    const parsed = createDeploymentSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Invalid deployment details',
        400,
        parsed.error.issues[0]?.message
      );
    }

    let resolvedSha = parsed.data.commitSha?.trim();
    const branchName = parsed.data.branchName?.trim() || null;

    if (!resolvedSha && branchName) {
      const [br] = await db
        .select()
        .from(branches)
        .where(and(eq(branches.repoId, repoId), eq(branches.name, branchName)))
        .limit(1);
      if (!br) {
        throw new AppError('NOT_FOUND', `Branch "${branchName}" not found in this repository`, 404);
      }
      resolvedSha = br.headSha;
    }

    if (!resolvedSha) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Select either a commit or a branch to attach this environment URL',
        400
      );
    }

    const [created] = await db
      .insert(deployments)
      .values({
        repoId,
        source: 'manual',
        githubDeploymentId: null,
        environment: parsed.data.environment.trim(),
        commitSha: resolvedSha,
        branchName,
        url: parsed.data.url.trim(),
        status: parsed.data.status,
        creator: 'manual',
        description: parsed.data.description?.trim() || null,
        updatedAt: new Date(),
      })
      .returning();

    return {
      ...created,
      updatedAt: created.updatedAt.toISOString(),
    };
  });

  app.delete('/api/repos/:id/deployments/:deploymentId', async (req) => {
    const { id, deploymentId } = req.params as { id: string; deploymentId: string };
    const repoId = Number(id);
    const depId = Number(deploymentId);
    if (!Number.isInteger(repoId) || !Number.isInteger(depId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid ID', 400);
    }

    await db
      .delete(deployments)
      .where(and(eq(deployments.id, depId), eq(deployments.repoId, repoId)));
    return { ok: true };
  });
}

