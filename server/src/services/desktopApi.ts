import { and, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import type {
  AuthStatus,
  ComparisonResult,
  ComparisonTarget,
  DeploymentRecord,
  DeploymentStatus,
  GitHubRepoCandidate,
  GraphPayload,
  InsightsPayload,
  RepoSummary,
} from '@git-pensive/shared';
import { closeDatabase, db, initDatabase } from '../db/index.js';
import { branches, deployments, repositories } from '../db/schema.js';
import {
  addAndSyncRepository,
  deletePat,
  getAuthStatus as getAuthStatusService,
  getRepoGraphPayload,
  listAccessibleGitHubRepos,
  savePat,
  syncRepositoryById,
} from './githubSync.js';
import { buildInsightsPayload, compareGraphTargets } from './graphEngine.js';
import { AppError } from '../utils/errors.js';

export { initDatabase, closeDatabase };

const saveTokenSchema = z.object({
  token: z.string().min(1, 'Personal Access Token is required'),
});

const addRepoSchema = z.object({
  identifier: z.string().min(3, 'Enter owner/repo or a GitHub repository URL'),
});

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

export interface CompareParams {
  baseType: 'branch' | 'environment';
  baseName: string;
  headType: 'branch' | 'environment';
  headName: string;
}

export interface CreateDeploymentInput {
  environment: string;
  url: string;
  commitSha?: string;
  branchName?: string;
  status?: DeploymentStatus;
  description?: string;
}

export const desktopApi = {
  getAuthStatus(): Promise<AuthStatus> {
    return getAuthStatusService();
  },

  async saveToken(token: string): Promise<AuthStatus> {
    const parsed = saveTokenSchema.safeParse({ token });
    if (!parsed.success) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Invalid token payload',
        400,
        parsed.error.issues[0]?.message
      );
    }
    return savePat(parsed.data.token);
  },

  async deleteToken(): Promise<{ ok: boolean }> {
    await deletePat();
    return { ok: true };
  },

  listGitHubRepos(query?: string): Promise<GitHubRepoCandidate[]> {
    return listAccessibleGitHubRepos(query);
  },

  async listRepos(): Promise<RepoSummary[]> {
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
        branchCount: sql<number>`(SELECT COUNT(*) FROM ${branches} WHERE ${branches.repoId} = ${repositories.id})`,
        deploymentCount: sql<number>`(SELECT COUNT(*) FROM ${deployments} WHERE ${deployments.repoId} = ${repositories.id})`,
      })
      .from(repositories)
      .orderBy(desc(repositories.lastSyncedAt), desc(repositories.createdAt));

    return rows.map((r) => ({
      ...r,
      lastSyncedAt: r.lastSyncedAt?.toISOString() ?? null,
    }));
  },

  async addRepo(identifier: string): Promise<RepoSummary> {
    const parsed = addRepoSchema.safeParse({ identifier });
    if (!parsed.success) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Repository identifier is required',
        400,
        parsed.error.issues[0]?.message
      );
    }
    return addAndSyncRepository(parsed.data.identifier);
  },

  async syncRepo(repoId: number): Promise<{ ok: boolean; syncedAt: string }> {
    if (!Number.isInteger(repoId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid repository ID', 400);
    }
    await syncRepositoryById(repoId);
    return { ok: true, syncedAt: new Date().toISOString() };
  },

  async deleteRepo(repoId: number): Promise<{ ok: boolean }> {
    if (!Number.isInteger(repoId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid repository ID', 400);
    }
    await db.delete(repositories).where(eq(repositories.id, repoId));
    return { ok: true };
  },

  async getGraph(repoId: number): Promise<GraphPayload> {
    if (!Number.isInteger(repoId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid repository ID', 400);
    }
    return getRepoGraphPayload(repoId);
  },

  async getInsights(repoId: number): Promise<InsightsPayload> {
    if (!Number.isInteger(repoId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid repository ID', 400);
    }
    const graph = await getRepoGraphPayload(repoId);
    return buildInsightsPayload(graph);
  },

  async compare(repoId: number, params: CompareParams): Promise<ComparisonResult> {
    if (!Number.isInteger(repoId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid repository ID', 400);
    }
    const { baseType = 'branch', baseName, headType = 'branch', headName } = params;
    if (!baseName || !headName) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Both baseName and headName are required for comparison',
        400
      );
    }

    const graph = await getRepoGraphPayload(repoId);

    const resolveTarget = (type: 'branch' | 'environment', name: string): ComparisonTarget => {
      if (type === 'environment') {
        const env = graph.environments.find((e) => e.environment === name);
        if (!env) {
          throw new AppError('NOT_FOUND', `Environment "${name}" not found`, 404);
        }
        return { type: 'environment', name, sha: env.latestDeployment.commitSha };
      }
      const br = graph.branches.find((b) => b.name === name);
      if (!br) {
        throw new AppError('NOT_FOUND', `Branch "${name}" not found`, 404);
      }
      return { type: 'branch', name, sha: br.headSha };
    };

    const baseTarget = resolveTarget(baseType, baseName);
    const headTarget = resolveTarget(headType, headName);

    return compareGraphTargets(graph, baseTarget, headTarget);
  },

  async createDeployment(repoId: number, body: CreateDeploymentInput): Promise<DeploymentRecord> {
    if (!Number.isInteger(repoId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid repository ID', 400);
    }
    const parsed = createDeploymentSchema.safeParse(body);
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
      source: created.source === 'manual' ? 'manual' : 'github',
      status: parsed.data.status,
      updatedAt: created.updatedAt.toISOString(),
    };
  },

  async deleteDeployment(repoId: number, deploymentId: number): Promise<{ ok: boolean }> {
    if (!Number.isInteger(repoId) || !Number.isInteger(deploymentId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid ID', 400);
    }
    await db
      .delete(deployments)
      .where(and(eq(deployments.id, deploymentId), eq(deployments.repoId, repoId)));
    return { ok: true };
  },
};

