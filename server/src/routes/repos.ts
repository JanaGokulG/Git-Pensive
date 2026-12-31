import type { FastifyInstance } from 'fastify';
import { desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.js';
import { branches, deployments, repositories } from '../db/schema.js';
import {
  addAndSyncRepository,
  listAccessibleGitHubRepos,
  syncRepositoryById,
} from '../services/githubSync.js';
import { AppError } from '../utils/errors.js';

const addRepoSchema = z.object({
  identifier: z.string().min(3, 'Enter owner/repo or a GitHub repository URL'),
});

export async function repoRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/github/repos', async (req) => {
    const { q } = req.query as { q?: string };
    return listAccessibleGitHubRepos(q);
  });

  app.get('/api/repos', async () => {
    const rows = await db
      .select({
        id: repositories.id,
        owner: repositories.owner,
        name: repositories.name,
        fullName: repositories.fullName,
        description: repositories.description,
        isPrivate: repositories.isPrivate,
        defaultBranch: repositories.defaultBranch,
        htmlUrl: repositories.htmlUrl,
        lastSyncedAt: repositories.lastSyncedAt,
        branchCount: sql<number>`(SELECT COUNT(*)::int FROM ${branches} WHERE ${branches.repoId} = ${repositories.id})`,
        deploymentCount: sql<number>`(SELECT COUNT(*)::int FROM ${deployments} WHERE ${deployments.repoId} = ${repositories.id})`,
      })
      .from(repositories)
      .orderBy(desc(repositories.lastSyncedAt), desc(repositories.createdAt));

    return rows.map((r) => ({
      ...r,
      lastSyncedAt: r.lastSyncedAt?.toISOString() ?? null,
    }));
  });

  app.post('/api/repos', async (req) => {
    const parsed = addRepoSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Repository identifier is required',
        400,
        parsed.error.issues[0]?.message
      );
    }
    return addAndSyncRepository(parsed.data.identifier);
  });

  app.post('/api/repos/:id/sync', async (req) => {
    const { id } = req.params as { id: string };
    const repoId = Number(id);
    if (!Number.isInteger(repoId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid repository ID', 400);
    }
    await syncRepositoryById(repoId);
    return { ok: true, syncedAt: new Date().toISOString() };
  });

  app.delete('/api/repos/:id', async (req) => {
    const { id } = req.params as { id: string };
    const repoId = Number(id);
    if (!Number.isInteger(repoId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid repository ID', 400);
    }
    await db.delete(repositories).where(eq(repositories.id, repoId));
    return { ok: true };
  });
}

