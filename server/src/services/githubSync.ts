import { Octokit } from '@octokit/rest';
import { eq, and } from 'drizzle-orm';
import type {
  AuthStatus,
  BranchInfo,
  CiStatus,
  DeploymentRecord,
  DeploymentStatus,
  GitHubRepoCandidate,
  GraphPayload,
  PullRequestBadge,
  RepoSummary,
} from '@git-pensive/shared';
import { db } from '../db/index.js';
import { branches, commits, deployments, repositories, settings } from '../db/schema.js';
import { decryptText, encryptText } from '../utils/crypto.js';
import { AppError, mapGitHubError } from '../utils/errors.js';
import { buildGraphPayload, pickBranchColor } from './graphEngine.js';

const PAT_KEY = 'github_pat';
const MAX_COMMITS_KEY = 'max_commits_per_branch';

export async function getStoredPat(): Promise<string | null> {
  const rows = await db.select().from(settings).where(eq(settings.key, PAT_KEY)).limit(1);
  if (rows.length === 0) return null;
  try {
    return decryptText(rows[0].value);
  } catch {
    return null;
  }
}

export async function savePat(token: string): Promise<AuthStatus> {
  const cleanToken = token.trim();
  if (!cleanToken) {
    throw new AppError('VALIDATION_ERROR', 'Personal Access Token cannot be empty', 400);
  }
  const octokit = new Octokit({ auth: cleanToken });
  try {
    const [userRes, rateRes] = await Promise.all([
      octokit.users.getAuthenticated(),
      octokit.rateLimit.get(),
    ]);

    const encrypted = encryptText(cleanToken);
    await db
      .insert(settings)
      .values({ key: PAT_KEY, value: encrypted, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: encrypted, updatedAt: new Date() },
      });

    return {
      authenticated: true,
      username: userRes.data.login,
      name: userRes.data.name ?? undefined,
      avatarUrl: userRes.data.avatar_url,
      rateLimitRemaining: rateRes.data.resources.core.remaining,
      rateLimitLimit: rateRes.data.resources.core.limit,
      rateLimitResetAt: new Date(rateRes.data.resources.core.reset * 1000).toISOString(),
    };
  } catch (err) {
    throw mapGitHubError(err);
  }
}

export async function deletePat(): Promise<void> {
  await db.delete(settings).where(eq(settings.key, PAT_KEY));
}

export async function getAuthStatus(): Promise<AuthStatus> {
  const token = await getStoredPat();
  const octokit = new Octokit(token ? { auth: token } : {});
  try {
    if (!token) {
      const rateRes = await octokit.rateLimit.get();
      return {
        authenticated: false,
        rateLimitRemaining: rateRes.data.resources.core.remaining,
        rateLimitLimit: rateRes.data.resources.core.limit,
        rateLimitResetAt: new Date(rateRes.data.resources.core.reset * 1000).toISOString(),
      };
    }
    const [userRes, rateRes] = await Promise.all([
      octokit.users.getAuthenticated(),
      octokit.rateLimit.get(),
    ]);
    return {
      authenticated: true,
      username: userRes.data.login,
      name: userRes.data.name ?? undefined,
      avatarUrl: userRes.data.avatar_url,
      rateLimitRemaining: rateRes.data.resources.core.remaining,
      rateLimitLimit: rateRes.data.resources.core.limit,
      rateLimitResetAt: new Date(rateRes.data.resources.core.reset * 1000).toISOString(),
    };
  } catch {
    return { authenticated: false };
  }
}

export async function getMaxCommitsPerBranch(): Promise<number> {
  const rows = await db
    .select()
    .from(settings)
    .where(eq(settings.key, MAX_COMMITS_KEY))
    .limit(1);
  if (rows.length === 0) return 60;
  const parsed = Number(rows[0].value);
  return Number.isFinite(parsed) && parsed >= 10 && parsed <= 200 ? parsed : 60;
}

export async function createOctokit(): Promise<Octokit> {
  const token = await getStoredPat();
  return new Octokit(token ? { auth: token } : {});
}

export async function listAccessibleGitHubRepos(query?: string): Promise<GitHubRepoCandidate[]> {
  const token = await getStoredPat();
  if (!token) {
    throw new AppError(
      'AUTH_ERROR',
      'Connect your GitHub account first to view your repositories',
      401,
      'Add a Personal Access Token with the "repo" scope to continue.'
    );
  }
  const octokit = new Octokit({ auth: token });
  try {
    const [userRes, res] = await Promise.all([
      octokit.users.getAuthenticated(),
      octokit.repos.listForAuthenticatedUser({
        sort: 'updated',
        direction: 'desc',
        per_page: 100,
        affiliation: 'owner',
      }),
    ]);

    const ownerLogin = userRes.data.login.toLowerCase();
    const q = query?.trim().toLowerCase();
    return res.data
      .filter((r) => r.owner.login.toLowerCase() === ownerLogin)
      .filter((r) => !q || r.full_name.toLowerCase().includes(q) || (r.description ?? '').toLowerCase().includes(q))
      .map((r) => ({
        id: r.id,
        owner: r.owner.login,
        name: r.name,
        fullName: r.full_name,
        description: r.description,
        isPrivate: r.private,
        defaultBranch: r.default_branch,
        htmlUrl: r.html_url,
        updatedAt: r.updated_at,
        language: r.language,
      }));
  } catch (err) {
    throw mapGitHubError(err);
  }
}

export function parseRepoIdentifier(input: string): { owner: string; name: string } {
  const trimmed = input.trim().replace(/\.git$/, '').replace(/\/+$/, '');
  const urlMatch = trimmed.match(/github\.com[/:]([^/]+)\/([^/]+)/i);
  if (urlMatch) {
    return { owner: urlMatch[1], name: urlMatch[2] };
  }
  const parts = trimmed.split('/').filter(Boolean);
  if (parts.length === 2) {
    return { owner: parts[0], name: parts[1] };
  }
  throw new AppError(
    'VALIDATION_ERROR',
    'Invalid repository format',
    400,
    'Use "owner/repo" or a full GitHub URL (e.g., https://github.com/vercel/next.js).'
  );
}

export async function addAndSyncRepository(identifier: string): Promise<RepoSummary> {
  const token = await getStoredPat();
  if (!token) {
    throw new AppError(
      'AUTH_ERROR',
      'Connect your GitHub account before tracking repositories',
      401,
      'Open the Token Vault and enter your Personal Access Token.'
    );
  }

  const { owner, name } = parseRepoIdentifier(identifier);
  const octokit = new Octokit({ auth: token });

  try {
    const [userRes, repoRes] = await Promise.all([
      octokit.users.getAuthenticated(),
      octokit.repos.get({ owner, repo: name }),
    ]);

    const authLogin = userRes.data.login;
    const data = repoRes.data;

    if (data.owner.login.toLowerCase() !== authLogin.toLowerCase()) {
      throw new AppError(
        'AUTH_ERROR',
        `Only repositories owned by @${authLogin} can be tracked`,
        403,
        `"${data.full_name}" belongs to @${data.owner.login}. Select a repository from your own GitHub account.`
      );
    }

    const [saved] = await db
      .insert(repositories)
      .values({
        owner: data.owner.login,
        name: data.name,
        fullName: data.full_name,
        description: data.description,
        isPrivate: data.private,
        defaultBranch: data.default_branch,
        htmlUrl: data.html_url,
      })
      .onConflictDoUpdate({
        target: repositories.fullName,
        set: {
          description: data.description,
          isPrivate: data.private,
          defaultBranch: data.default_branch,
          htmlUrl: data.html_url,
        },
      })
      .returning();

    await syncRepositoryById(saved.id);

    const [updated] = await db
      .select()
      .from(repositories)
      .where(eq(repositories.id, saved.id))
      .limit(1);

    return {
      id: updated.id,
      owner: updated.owner,
      name: updated.name,
      fullName: updated.fullName,
      description: updated.description,
      isPrivate: updated.isPrivate,
      defaultBranch: updated.defaultBranch,
      htmlUrl: updated.htmlUrl,
      lastSyncedAt: updated.lastSyncedAt?.toISOString() ?? null,
    };
  } catch (err) {
    throw mapGitHubError(err);
  }
}

function normalizeStatus(state?: string): DeploymentStatus {
  switch (state) {
    case 'success':
    case 'pending':
    case 'in_progress':
    case 'queued':
    case 'failure':
    case 'error':
    case 'inactive':
      return state;
    default:
      return 'pending';
  }
}

export async function syncRepositoryById(repoId: number): Promise<void> {
  const [repo] = await db
    .select()
    .from(repositories)
    .where(eq(repositories.id, repoId))
    .limit(1);

  if (!repo) {
    throw new AppError('NOT_FOUND', 'Tracked repository not found', 404);
  }

  const octokit = await createOctokit();
  const maxPerBranch = await getMaxCommitsPerBranch();

  try {
    // 1. Fetch repo metadata + branches
    const [repoRes, branchesRes] = await Promise.all([
      octokit.repos.get({ owner: repo.owner, repo: repo.name }),
      octokit.repos.listBranches({ owner: repo.owner, repo: repo.name, per_page: 50 }),
    ]);

    const defaultBranch = repoRes.data.default_branch;

    // Replace branches for this repo
    await db.delete(branches).where(eq(branches.repoId, repoId));

    const branchRows = branchesRes.data.map((b, idx) => ({
      repoId,
      name: b.name,
      headSha: b.commit.sha,
      isProtected: Boolean(b.protected),
      color: pickBranchColor(b.name, defaultBranch, idx),
    }));

    if (branchRows.length > 0) {
      await db.insert(branches).values(branchRows);
    }

    // 2. Fetch commits across active branches (limit to top 15 branches so we stay snappy)
    const prioritizedBranches = [...branchRows]
      .sort((a, b) => {
        if (a.name === defaultBranch) return -1;
        if (b.name === defaultBranch) return 1;
        return a.name.localeCompare(b.name);
      })
      .slice(0, 15);

    const commitMap = new Map<
      string,
      {
        repoId: number;
        sha: string;
        message: string;
        authorName: string;
        authorEmail: string | null;
        authorAvatar: string | null;
        committedAt: Date;
        parentShas: string[];
        ciStatus: CiStatus;
        ciSummary: string | null;
        ciUrl: string | null;
        pullRequests: PullRequestBadge[];
        htmlUrl: string;
      }
    >();

    // Fetch commits with modest concurrency (4 at a time)
    for (let i = 0; i < prioritizedBranches.length; i += 4) {
      const batch = prioritizedBranches.slice(i, i + 4);
      const results = await Promise.all(
        batch.map((b) =>
          octokit.repos.listCommits({
            owner: repo.owner,
            repo: repo.name,
            sha: b.headSha,
            per_page: Math.min(maxPerBranch, 100),
          })
        )
      );

      for (const res of results) {
        for (const c of res.data) {
          if (commitMap.has(c.sha)) continue;
          const committedDate =
            c.commit.author?.date || c.commit.committer?.date || new Date().toISOString();
          commitMap.set(c.sha, {
            repoId,
            sha: c.sha,
            message: c.commit.message || '(no message)',
            authorName: c.commit.author?.name || c.author?.login || 'Unknown',
            authorEmail: c.commit.author?.email ?? null,
            authorAvatar: c.author?.avatar_url ?? null,
            committedAt: new Date(committedDate),
            parentShas: c.parents.map((p) => p.sha),
            ciStatus: null,
            ciSummary: null,
            ciUrl: null,
            pullRequests: [],
            htmlUrl: c.html_url,
          });
        }
      }
    }

    // 3. Fetch Pull Requests (single paginated call, best-effort)
    try {
      const prRes = await octokit.pulls.list({
        owner: repo.owner,
        repo: repo.name,
        state: 'all',
        sort: 'updated',
        direction: 'desc',
        per_page: 50,
      });

      for (const pr of prRes.data) {
        const badge: PullRequestBadge = {
          number: pr.number,
          title: pr.title,
          state: pr.merged_at ? 'merged' : pr.state === 'open' ? 'open' : 'closed',
          draft: Boolean(pr.draft),
          htmlUrl: pr.html_url,
          headRef: pr.head.ref,
          baseRef: pr.base.ref,
        };
        const candidateShas = [pr.head.sha, pr.merge_commit_sha].filter(
          (s): s is string => Boolean(s)
        );
        for (const sha of candidateShas) {
          const target = commitMap.get(sha);
          if (target && !target.pullRequests.some((existing) => existing.number === badge.number)) {
            target.pullRequests.push(badge);
          }
        }
      }
    } catch {
      // Best-effort PR fetch
    }

    // 4. Fetch GitHub Deployments & latest statuses (best-effort)
    const deployedShas = new Set<string>();
    try {
      const depRes = await octokit.repos.listDeployments({
        owner: repo.owner,
        repo: repo.name,
        per_page: 25,
      });

      await db
        .delete(deployments)
        .where(and(eq(deployments.repoId, repoId), eq(deployments.source, 'github')));

      const ghDeployments: Array<typeof deployments.$inferInsert> = [];

      for (let i = 0; i < depRes.data.length; i += 5) {
        const batch = depRes.data.slice(i, i + 5);
        const statuses = await Promise.all(
          batch.map((d) =>
            octokit.repos
              .listDeploymentStatuses({
                owner: repo.owner,
                repo: repo.name,
                deployment_id: d.id,
                per_page: 1,
              })
              .catch(() => ({ data: [] }))
          )
        );

        batch.forEach((d, idx) => {
          const latestStatus = statuses[idx].data[0];
          const envUrl =
            latestStatus?.environment_url || latestStatus?.target_url || null;
          deployedShas.add(d.sha);
          ghDeployments.push({
            repoId,
            source: 'github',
            githubDeploymentId: String(d.id),
            environment: d.environment || 'production',
            commitSha: d.sha,
            branchName: d.ref && d.ref !== d.sha ? d.ref : null,
            url: envUrl,
            status: normalizeStatus(latestStatus?.state),
            creator: d.creator?.login ?? null,
            description: latestStatus?.description || d.description || null,
            updatedAt: new Date(latestStatus?.updated_at || d.updated_at || d.created_at),
          });
        });
      }

      if (ghDeployments.length > 0) {
        await db.insert(deployments).values(ghDeployments);
      }
    } catch {
      // Ignore deployment permission errors on repos where deployments aren't accessible
    }

    // 5. Fetch CI/CD Check Runs for branch HEADs & deployed commits (capped at 20 SHAs to stay snappy)
    try {
      const ciTargetShas = Array.from(
        new Set([
          ...prioritizedBranches.map((b) => b.headSha),
          ...Array.from(deployedShas),
        ])
      )
        .filter((sha) => commitMap.has(sha))
        .slice(0, 20);

      for (let i = 0; i < ciTargetShas.length; i += 5) {
        const batch = ciTargetShas.slice(i, i + 5);
        const checkResults = await Promise.all(
          batch.map((sha) =>
            octokit.checks
              .listForRef({ owner: repo.owner, repo: repo.name, ref: sha, per_page: 20 })
              .catch(() => null)
          )
        );

        batch.forEach((sha, idx) => {
          const res = checkResults[idx];
          const target = commitMap.get(sha);
          if (!res || !target || res.data.check_runs.length === 0) return;

          const runs = res.data.check_runs;
          const total = runs.length;
          const failed = runs.filter(
            (r) =>
              r.conclusion === 'failure' ||
              r.conclusion === 'timed_out' ||
              r.conclusion === 'action_required'
          ).length;
          const pending = runs.filter((r) => r.status !== 'completed').length;
          const passed = runs.filter((r) => r.conclusion === 'success').length;

          if (failed > 0) {
            target.ciStatus = 'failure';
            target.ciSummary = `${failed}/${total} checks failed`;
          } else if (pending > 0) {
            target.ciStatus = 'pending';
            target.ciSummary = `${pending}/${total} checks running`;
          } else if (passed > 0) {
            target.ciStatus = 'success';
            target.ciSummary = `${passed}/${total} checks passed`;
          } else {
            target.ciStatus = 'neutral';
            target.ciSummary = `${total} checks completed`;
          }
          target.ciUrl = runs[0]?.html_url ?? null;
        });
      }
    } catch {
      // Best-effort CI checks
    }

    // Replace commits for this repo cleanly (with CI & PR metadata attached)
    await db.delete(commits).where(eq(commits.repoId, repoId));
    const allCommits = Array.from(commitMap.values());
    for (let i = 0; i < allCommits.length; i += 100) {
      await db.insert(commits).values(allCommits.slice(i, i + 100));
    }

    await db
      .update(repositories)
      .set({
        description: repoRes.data.description,
        isPrivate: repoRes.data.private,
        defaultBranch,
        lastSyncedAt: new Date(),
      })
      .where(eq(repositories.id, repoId));
  } catch (err) {
    throw mapGitHubError(err);
  }
}

export async function getRepoGraphPayload(repoId: number): Promise<GraphPayload> {
  const [repo] = await db
    .select()
    .from(repositories)
    .where(eq(repositories.id, repoId))
    .limit(1);

  if (!repo) {
    throw new AppError('NOT_FOUND', 'Tracked repository not found', 404);
  }

  const [branchRows, commitRows, deploymentRows] = await Promise.all([
    db.select().from(branches).where(eq(branches.repoId, repoId)),
    db.select().from(commits).where(eq(commits.repoId, repoId)),
    db.select().from(deployments).where(eq(deployments.repoId, repoId)),
  ]);

  const repoSummary: RepoSummary = {
    id: repo.id,
    owner: repo.owner,
    name: repo.name,
    fullName: repo.fullName,
    description: repo.description,
    isPrivate: repo.isPrivate,
    defaultBranch: repo.defaultBranch,
    htmlUrl: repo.htmlUrl,
    lastSyncedAt: repo.lastSyncedAt?.toISOString() ?? null,
    branchCount: branchRows.length,
    deploymentCount: deploymentRows.length,
  };

  const mappedBranches: BranchInfo[] = branchRows.map((b) => ({
    id: b.id,
    repoId: b.repoId,
    name: b.name,
    headSha: b.headSha,
    isProtected: b.isProtected,
    color: b.color,
    isDefault: b.name === repo.defaultBranch,
  }));

  const mappedDeployments: DeploymentRecord[] = deploymentRows.map((d) => ({
    id: d.id,
    repoId: d.repoId,
    source: d.source === 'manual' ? 'manual' : 'github',
    githubDeploymentId: d.githubDeploymentId,
    environment: d.environment,
    commitSha: d.commitSha,
    branchName: d.branchName,
    url: d.url,
    status: normalizeStatus(d.status),
    creator: d.creator,
    description: d.description,
    updatedAt: d.updatedAt.toISOString(),
  }));

  return buildGraphPayload(repoSummary, mappedBranches, commitRows, mappedDeployments);
}

