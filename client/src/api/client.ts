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

type IpcResult<T> = { ok: true; data: T } | { ok: false; error: ApiErrorPayload };

interface DesktopBridge {
  isDesktop: true;
  platform: string;
  invoke<T>(channel: string, ...args: unknown[]): Promise<IpcResult<T>>;
}

declare global {
  interface Window {
    gitPensive?: DesktopBridge;
  }
}

async function callIpc<T>(channel: string, ...args: unknown[]): Promise<T> {
  const bridge = window.gitPensive;
  if (!bridge) {
    throw new ClientApiError({
      code: 'FATAL',
      message: 'Desktop IPC bridge is not available',
      statusCode: 0,
    });
  }
  const result = await bridge.invoke<T>(channel, ...args);
  if (!result.ok) {
    throw new ClientApiError(result.error);
  }
  return result.data;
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

const isDesktop = () => typeof window !== 'undefined' && Boolean(window.gitPensive?.isDesktop);

export const api = {
  getAuthStatus: () =>
    isDesktop()
      ? callIpc<AuthStatus>('gitPensive:getAuthStatus')
      : request<AuthStatus>('/api/auth/status'),

  saveToken: (token: string) =>
    isDesktop()
      ? callIpc<AuthStatus>('gitPensive:saveToken', token)
      : request<AuthStatus>('/api/auth/token', {
          method: 'PUT',
          body: JSON.stringify({ token }),
        }),

  deleteToken: () =>
    isDesktop()
      ? callIpc<{ ok: boolean }>('gitPensive:deleteToken')
      : request<{ ok: boolean }>('/api/auth/token', {
          method: 'DELETE',
        }),

  listGitHubRepos: (q?: string) =>
    isDesktop()
      ? callIpc<GitHubRepoCandidate[]>('gitPensive:listGitHubRepos', q)
      : request<GitHubRepoCandidate[]>(
          `/api/github/repos${q ? `?q=${encodeURIComponent(q)}` : ''}`
        ),

  listRepos: () =>
    isDesktop()
      ? callIpc<RepoSummary[]>('gitPensive:listRepos')
      : request<RepoSummary[]>('/api/repos'),

  addRepo: (identifier: string) =>
    isDesktop()
      ? callIpc<RepoSummary>('gitPensive:addRepo', identifier)
      : request<RepoSummary>('/api/repos', {
          method: 'POST',
          body: JSON.stringify({ identifier }),
        }),

  syncRepo: (id: number) =>
    isDesktop()
      ? callIpc<{ ok: boolean; syncedAt: string }>('gitPensive:syncRepo', id)
      : request<{ ok: boolean; syncedAt: string }>(`/api/repos/${id}/sync`, {
          method: 'POST',
        }),

  deleteRepo: (id: number) =>
    isDesktop()
      ? callIpc<{ ok: boolean }>('gitPensive:deleteRepo', id)
      : request<{ ok: boolean }>(`/api/repos/${id}`, {
          method: 'DELETE',
        }),

  getGraph: (id: number) =>
    isDesktop()
      ? callIpc<GraphPayload>('gitPensive:getGraph', id)
      : request<GraphPayload>(`/api/repos/${id}/graph`),

  getInsights: (id: number) =>
    isDesktop()
      ? callIpc<InsightsPayload>('gitPensive:getInsights', id)
      : request<InsightsPayload>(`/api/repos/${id}/insights`),

  compare: (
    id: number,
    params: {
      baseType: 'branch' | 'environment';
      baseName: string;
      headType: 'branch' | 'environment';
      headName: string;
    }
  ) => {
    if (isDesktop()) {
      return callIpc<ComparisonResult>('gitPensive:compare', id, params);
    }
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
    isDesktop()
      ? callIpc<DeploymentRecord>('gitPensive:createDeployment', repoId, body)
      : request<DeploymentRecord>(`/api/repos/${repoId}/deployments`, {
          method: 'POST',
          body: JSON.stringify(body),
        }),

  deleteDeployment: (repoId: number, deploymentId: number) =>
    isDesktop()
      ? callIpc<{ ok: boolean }>('gitPensive:deleteDeployment', repoId, deploymentId)
      : request<{ ok: boolean }>(`/api/repos/${repoId}/deployments/${deploymentId}`, {
          method: 'DELETE',
        }),
};
