import type {
  ApiErrorPayload,
  AuthStatus,
  ComparisonResult,
  DeploymentRecord,
  DeploymentStatus,
  GitHubRepoCandidate,
  GraphPayload,
  InsightsPayload,
  RepoSummary,
} from '@git-pensive/shared';

export class ClientApiError extends Error {
  public readonly payload: ApiErrorPayload;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.payload = payload;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    const headers: Record<string, string> = {
      ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers as Record<string, string> | undefined),
    };
    res = await fetch(url, {
      ...init,
      headers,
    });
  } catch (err) {
    throw new ClientApiError({
      code: 'FATAL',
      message: 'Unable to reach the Git Pensive server',
      details: err instanceof Error ? err.message : 'Network connection failed',
      statusCode: 0,
    });
  }

  if (!res.ok) {
    let payload: ApiErrorPayload | null = null;
    try {
      payload = (await res.json()) as ApiErrorPayload;
    } catch {
      // ignore non-json error body
    }
    throw new ClientApiError(
      payload && payload.code
        ? payload
        : {
            code: res.status === 404 ? 'NOT_FOUND' : res.status === 401 ? 'AUTH_ERROR' : 'FATAL',
            message: `Request failed with status ${res.status}`,
            details: res.statusText,
            statusCode: res.status,
          }
    );
  }

  return (await res.json()) as T;
}

export const api = {
  getAuthStatus: () => request<AuthStatus>('/api/auth/status'),
  saveToken: (token: string) =>
    request<AuthStatus>('/api/auth/token', {
      method: 'PUT',
      body: JSON.stringify({ token }),
    }),
  deleteToken: () =>
    request<{ ok: boolean }>('/api/auth/token', {
      method: 'DELETE',
    }),

  listGitHubRepos: (q?: string) =>
    request<GitHubRepoCandidate[]>(
      `/api/github/repos${q ? `?q=${encodeURIComponent(q)}` : ''}`
    ),

  listRepos: () => request<RepoSummary[]>('/api/repos'),
  addRepo: (identifier: string) =>
    request<RepoSummary>('/api/repos', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    }),
  syncRepo: (id: number) =>
    request<{ ok: boolean; syncedAt: string }>(`/api/repos/${id}/sync`, {
      method: 'POST',
    }),
  deleteRepo: (id: number) =>
    request<{ ok: boolean }>(`/api/repos/${id}`, {
      method: 'DELETE',
    }),

  getGraph: (id: number) => request<GraphPayload>(`/api/repos/${id}/graph`),
  getInsights: (id: number) => request<InsightsPayload>(`/api/repos/${id}/insights`),
  compare: (
    id: number,
    params: {
      baseType: 'branch' | 'environment';
      baseName: string;
      headType: 'branch' | 'environment';
      headName: string;
    }
  ) => {
    const qs = new URLSearchParams(params).toString();
    return request<ComparisonResult>(`/api/repos/${id}/compare?${qs}`);
  },

  createDeployment: (
    repoId: number,
    body: {
      environment: string;
      url: string;
      commitSha?: string;
      branchName?: string;
      status?: DeploymentStatus;
      description?: string;
    }
  ) =>
    request<DeploymentRecord>(`/api/repos/${repoId}/deployments`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  deleteDeployment: (repoId: number, deploymentId: number) =>
    request<{ ok: boolean }>(`/api/repos/${repoId}/deployments/${deploymentId}`, {
      method: 'DELETE',
    }),
};

