import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import { checkDbHealth } from './db/index.js';
import { AppError } from './utils/errors.js';
import { authRoutes } from './routes/auth.js';
import { repoRoutes } from './routes/repos.js';
import { graphRoutes } from './routes/graph.js';
import { deploymentRoutes } from './routes/deployments.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function buildServer() {
  const app = Fastify({ logger: true });

  app.register(cors, { origin: true });

  app.get('/api/health', async (_req, reply) => {
    const dbOk = await checkDbHealth();
    if (!dbOk) {
      return reply.code(503).send({ ok: false, db: 'down' });
    }
    return { ok: true, app: 'Git Pensive', db: 'connected' };
  });

  app.register(authRoutes);
  app.register(repoRoutes);
  app.register(graphRoutes);
  app.register(deploymentRoutes);

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof AppError) {
      return reply.code(err.statusCode).send(err.toPayload());
    }
    app.log.error(err);
    return reply.code(500).send({
      code: 'FATAL',
      message: 'An unexpected error occurred on the server',
      details: err instanceof Error ? err.message : String(err),
      statusCode: 500,
    });
  });

  // Serve built Vite SPA in production
  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.register(fastifyStatic, {
      root: clientDistPath,
      prefix: '/',
    });

    app.setNotFoundHandler((req, reply) => {
      if (req.url.startsWith('/api/')) {
        return reply.code(404).send({
          code: 'NOT_FOUND',
          message: `Route ${req.url} not found`,
          statusCode: 404,
        });
      }
      return reply.sendFile('index.html');
    });
  }

  return app;
}

