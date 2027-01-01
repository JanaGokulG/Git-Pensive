export type DeploymentSource = 'github' | 'manual';

export type CiStatus = 'success' | 'failure' | 'pending' | 'neutral' | null;

export interface PullRequestBadge {
  number: number;
  title: string;
  state: 'open' | 'merged' | 'closed';
  draft: boolean;
  htmlUrl: string;
  headRef: string;
  baseRef: string;
}

export type DeploymentStatus =
  | 'success'
  | 'pending'
  | 'in_progress'
  | 'queued'
  | 'failure'
  | 'error'
  | 'inactive';

export interface AuthStatus {
  authenticated: boolean;
  username?: string;
  name?: string;
  avatarUrl?: string;
  rateLimitRemaining?: number;
  rateLimitLimit?: number;
  rateLimitResetAt?: string;
}

export interface GitHubRepoCandidate {
  id: number;
  owner: string;
  name: string;
  fullName: string;
  description: string | null;
  isPrivate: boolean;
  defaultBranch: string;
  htmlUrl: string;
  updatedAt: string | null;
  language: string | null;
}

export interface RepoSummary {
  id: number;
  owner: string;
  name: string;
  fullName: string;
  description: string | null;
  isPrivate: boolean;
  defaultBranch: string;
  htmlUrl: string;
  lastSyncedAt: string | null;
  branchCount?: number;
  deploymentCount?: number;
}

export interface BranchInfo {
  id: number;
  repoId: number;
  name: string;
  headSha: string;
  isProtected: boolean;
  color: string;
  isDefault: boolean;
}

export interface DeploymentRecord {
  id: number;
  repoId: number;
  source: DeploymentSource;
  githubDeploymentId: string | null;
  environment: string;
  commitSha: string;
  branchName: string | null;
  url: string | null;
  status: DeploymentStatus;
  creator: string | null;
  description: string | null;
  updatedAt: string;
}

export interface CommitNodeData {
  sha: string;
  shortSha: string;
  message: string;
  summary: string;
  authorName: string;
  authorEmail: string | null;
  authorAvatar: string | null;
  committedAt: string;
  parentShas: string[];
  childShas: string[];
  headBranches: string[];
  containedInBranches: string[];
  primaryBranch: string;
  lane: number;
  isMerge: boolean;
  isDivergence: boolean;
  deployments: DeploymentRecord[];
  ciStatus: CiStatus;
  ciSummary: string | null;
  ciUrl: string | null;
  pullRequests: PullRequestBadge[];
  htmlUrl: string;
}

export interface GraphEdgeData {
  id: string;
  source: string;
  target: string;
  color: string;
  isMergeEdge: boolean;
}

export interface EnvironmentSummary {
  environment: string;
  latestDeployment: DeploymentRecord;
  isStale: boolean;
  commitsBehindHead: number;
  targetBranchHeadSha: string | null;
}

export interface GraphPayload {
  repo: RepoSummary;
  branches: BranchInfo[];
  commits: CommitNodeData[];
  edges: GraphEdgeData[];
  deployments: DeploymentRecord[];
  environments: EnvironmentSummary[];
}

export interface ComparisonTarget {
  type: 'branch' | 'environment';
  name: string;
  sha: string;
}

export interface ComparisonResult {
  base: ComparisonTarget;
  head: ComparisonTarget;
  mergeBaseSha: string | null;
  aheadCount: number;
  behindCount: number;
  aheadCommits: CommitNodeData[];
  behindCommits: CommitNodeData[];
  highlightedShas: string[];
}

export interface EnvironmentDriftItem {
  id: string;
  baseLabel: string;
  baseType: 'branch' | 'environment';
  baseName: string;
  baseSha: string;
  headLabel: string;
  headType: 'branch' | 'environment';
  headName: string;
  headSha: string;
  aheadCount: number;
  behindCount: number;
  status: 'aligned' | 'ahead' | 'behind' | 'diverged';
  missingHotfixWarning: boolean;
}

export interface BranchHealthItem {
  name: string;
  color: string;
  headSha: string;
  lastCommitAt: string | null;
  daysSinceLastCommit: number;
  aheadCount: number;
  behindCount: number;
  status: 'merged' | 'stale' | 'active';
}

export interface UnmergedBranchGroup {
  branchName: string;
  branchColor: string;
  commits: CommitNodeData[];
}

export interface InsightsPayload {
  summary: {
    totalBranches: number;
    mergedBranches: number;
    staleBranches: number;
    activeBranches: number;
    unmergedCommitCount: number;
    driftedEnvironmentCount: number;
  };
  driftPairs: EnvironmentDriftItem[];
  branchHealth: BranchHealthItem[];
  unmergedWork: UnmergedBranchGroup[];
}

export interface ApiErrorPayload {
  code: 'FATAL' | 'RATE_LIMIT' | 'AUTH_ERROR' | 'NOT_FOUND' | 'VALIDATION_ERROR';
  message: string;
  details?: string;
  statusCode: number;
}

export interface UpdateCheckResult {
  status: 'up-to-date' | 'update-available' | 'error';
  currentVersion: string;
  latestVersion?: string;
  releaseName?: string;
  releaseNotes?: string;
  releaseUrl?: string;
  downloadUrl?: string;
  assetName?: string;
  errorMessage?: string;
}

export interface UpdateDownloadRequest {
  downloadUrl?: string;
  assetName?: string;
  releaseUrl?: string;
}

export interface UpdateDownloadResult {
  started: boolean;
  mode: 'installer' | 'browser';
  message: string;
}

