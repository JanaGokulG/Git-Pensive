import type { FastifyInstance } from 'fastify';
import type { ComparisonTarget } from '@git-pensive/shared';
import { getRepoGraphPayload } from '../services/githubSync.js';
import { buildInsightsPayload, compareGraphTargets } from '../services/graphEngine.js';
import { AppError } from '../utils/errors.js';

export async function graphRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/repos/:id/graph', async (req) => {
    const { id } = req.params as { id: string };
    const repoId = Number(id);
    if (!Number.isInteger(repoId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid repository ID', 400);
    }
    return getRepoGraphPayload(repoId);
  });

  app.get('/api/repos/:id/insights', async (req) => {
    const { id } = req.params as { id: string };
    const repoId = Number(id);
    if (!Number.isInteger(repoId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid repository ID', 400);
    }
    const graph = await getRepoGraphPayload(repoId);
    return buildInsightsPayload(graph);
  });

  app.get('/api/repos/:id/compare', async (req) => {
    const { id } = req.params as { id: string };
    const repoId = Number(id);
    if (!Number.isInteger(repoId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid repository ID', 400);
    }

    const { baseType = 'branch', baseName, headType = 'branch', headName } = req.query as {
      baseType?: 'branch' | 'environment';
      baseName?: string;
      headType?: 'branch' | 'environment';
      headName?: string;
    };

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
  });
}

