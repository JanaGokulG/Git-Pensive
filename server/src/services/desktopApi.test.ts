import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkDbHealth, closeDatabase, db, initDatabase } from '../db/index.js';
import { branches, repositories } from '../db/schema.js';
import { desktopApi } from './desktopApi.js';

describe('desktopApi with embedded native SQLite', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-pensive-sqlite-'));
    await initDatabase(tempDir);
  });

  afterEach(() => {
    closeDatabase();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('initializes local SQLite DB file and handles repo + deployment CRUD without any server', async () => {
    expect(await checkDbHealth()).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'gitpensive.db'))).toBe(true);

    expect(await desktopApi.listRepos()).toEqual([]);

    const [repo] = await db
      .insert(repositories)
      .values({
        owner: 'octocat',
        name: 'hello-world',
        fullName: 'octocat/hello-world',
        description: 'Demo repo',
        isPrivate: false,
        defaultBranch: 'main',
        htmlUrl: 'https://github.com/octocat/hello-world',
      })
      .returning();

    await db.insert(branches).values({
      repoId: repo.id,
      name: 'main',
      headSha: 'abc123def456',
      isProtected: true,
      color: '#38bdf8',
    });

    const deployment = await desktopApi.createDeployment(repo.id, {
      environment: 'production',
      url: 'https://example.com',
      branchName: 'main',
      status: 'success',
    });

    expect(deployment.commitSha).toBe('abc123def456');
    expect(deployment.environment).toBe('production');

    const listed = await desktopApi.listRepos();
    expect(listed).toHaveLength(1);
    expect(listed[0].branchCount).toBe(1);
    expect(listed[0].deploymentCount).toBe(1);

    await desktopApi.deleteDeployment(repo.id, deployment.id);
    await desktopApi.deleteRepo(repo.id);
    expect(await desktopApi.listRepos()).toEqual([]);
  });
});

