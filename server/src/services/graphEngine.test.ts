import { describe, expect, it } from 'vitest';
import type { BranchInfo, DeploymentRecord, RepoSummary } from '@git-pensive/shared';
import {
  buildGraphPayload,
  buildInsightsPayload,
  compareGraphTargets,
  type RawCommitRow,
} from './graphEngine.js';

const repo: RepoSummary = {
  id: 1,
  owner: 'acme',
  name: 'demo',
  fullName: 'acme/demo',
  description: 'Test repo',
  isPrivate: false,
  defaultBranch: 'main',
  htmlUrl: 'https://github.com/acme/demo',
  lastSyncedAt: '2026-01-01T00:00:00.000Z',
};

const branches: BranchInfo[] = [
  { id: 1, repoId: 1, name: 'main', headSha: 'c4', isProtected: true, color: '#818cf8', isDefault: true },
  { id: 2, repoId: 1, name: 'feature/auth', headSha: 'c3', isProtected: false, color: '#34d399', isDefault: false },
];

const commits: RawCommitRow[] = [
  {
    sha: 'c1',
    message: 'Initial commit',
    authorName: 'Alice',
    authorEmail: null,
    authorAvatar: null,
    committedAt: '2026-01-01T10:00:00.000Z',
    parentShas: [],
    htmlUrl: 'https://github.com/acme/demo/commit/c1',
  },
  {
    sha: 'c2',
    message: 'Main update',
    authorName: 'Alice',
    authorEmail: null,
    authorAvatar: null,
    committedAt: '2026-01-02T10:00:00.000Z',
    parentShas: ['c1'],
    htmlUrl: 'https://github.com/acme/demo/commit/c2',
  },
  {
    sha: 'c3',
    message: 'Add OAuth login',
    authorName: 'Bob',
    authorEmail: null,
    authorAvatar: null,
    committedAt: '2026-01-03T10:00:00.000Z',
    parentShas: ['c1'],
    htmlUrl: 'https://github.com/acme/demo/commit/c3',
  },
  {
    sha: 'c4',
    message: 'Hotfix banner',
    authorName: 'Alice',
    authorEmail: null,
    authorAvatar: null,
    committedAt: '2026-01-04T10:00:00.000Z',
    parentShas: ['c2'],
    htmlUrl: 'https://github.com/acme/demo/commit/c4',
  },
];

const deployments: DeploymentRecord[] = [
  {
    id: 10,
    repoId: 1,
    source: 'github',
    githubDeploymentId: '100',
    environment: 'Production',
    commitSha: 'c2',
    branchName: 'main',
    url: 'https://demo.example.com',
    status: 'success',
    creator: 'vercel',
    description: null,
    updatedAt: '2026-01-02T11:00:00.000Z',
  },
];

describe('graphEngine', () => {
  it('computes branch reachability, divergence points, and stale deployments', () => {
    const graph = buildGraphPayload(repo, branches, commits, deployments);

    const c1 = graph.commits.find((c) => c.sha === 'c1')!;
    const c3 = graph.commits.find((c) => c.sha === 'c3')!;
    const c4 = graph.commits.find((c) => c.sha === 'c4')!;

    expect(c1.isDivergence).toBe(true);
    expect(c1.containedInBranches).toEqual(['main', 'feature/auth']);
    expect(c3.containedInBranches).toEqual(['feature/auth']);
    expect(c4.headBranches).toEqual(['main']);

    // Production is deployed on c2 while main HEAD is c4 -> 1 commit behind
    expect(graph.environments).toHaveLength(1);
    expect(graph.environments[0].isStale).toBe(true);
    expect(graph.environments[0].commitsBehindHead).toBe(1);
  });

  it('compares two branches and computes ahead/behind and merge base', () => {
    const graph = buildGraphPayload(repo, branches, commits, deployments);
    const diff = compareGraphTargets(
      graph,
      { type: 'branch', name: 'main', sha: 'c4' },
      { type: 'branch', name: 'feature/auth', sha: 'c3' }
    );

    expect(diff.mergeBaseSha).toBe('c1');
    expect(diff.aheadCount).toBe(1);
    expect(diff.aheadCommits[0].sha).toBe('c3');
    expect(diff.behindCount).toBe(2);
    expect(diff.behindCommits.map((c) => c.sha)).toEqual(['c4', 'c2']);
  });

  it('builds insights for environment drift, stale/merged branches, and unmerged work', () => {
    const graph = buildGraphPayload(repo, branches, commits, deployments);
    const insights = buildInsightsPayload(graph);

    // Production (c2) vs main HEAD (c4) -> 1 commit ahead on main
    expect(insights.driftPairs).toHaveLength(1);
    expect(insights.driftPairs[0].aheadCount).toBe(1);
    expect(insights.driftPairs[0].status).toBe('ahead');

    // feature/auth has commit c3 (unmerged, older than 14 days in 2027) -> stale + unmerged work
    expect(insights.branchHealth).toHaveLength(1);
    expect(insights.branchHealth[0].name).toBe('feature/auth');
    expect(insights.branchHealth[0].aheadCount).toBe(1);
    expect(insights.summary.unmergedCommitCount).toBe(1);
    expect(insights.unmergedWork[0].commits[0].sha).toBe('c3');
  });
});

