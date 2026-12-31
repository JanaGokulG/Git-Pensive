export type DeploymentSource = 'github' | 'manual';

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

export interface ApiErrorPayload {
  code: 'FATAL' | 'RATE_LIMIT' | 'AUTH_ERROR' | 'NOT_FOUND' | 'VALIDATION_ERROR';
  message: string;
  details?: string;
  statusCode: number;
}

