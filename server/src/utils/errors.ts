import type { ApiErrorPayload } from '@git-pensive/shared';

export class AppError extends Error {
  public readonly code: ApiErrorPayload['code'];
  public readonly statusCode: number;
  public readonly details?: string;

  constructor(
    code: ApiErrorPayload['code'],
    message: string,
    statusCode = 500,
    details?: string
  ) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }

  toPayload(): ApiErrorPayload {
    return {
      code: this.code,
      message: this.message,
      details: this.details,
      statusCode: this.statusCode,
    };
  }
}

export function mapGitHubError(err: unknown): AppError {
  if (err instanceof AppError) return err;

  const anyErr = err as {
    status?: number;
    message?: string;
    response?: { headers?: Record<string, string>; data?: { message?: string } };
  };

  const status = anyErr?.status;
  const ghMsg = anyErr?.response?.data?.message || anyErr?.message || 'Unexpected GitHub API error';

  if (
    status === 429 ||
    (status === 403 &&
      (ghMsg.toLowerCase().includes('rate limit') ||
        anyErr?.response?.headers?.['x-ratelimit-remaining'] === '0'))
  ) {
    const resetHeader = anyErr?.response?.headers?.['x-ratelimit-reset'];
    const resetHint = resetHeader
      ? `Resets at ${new Date(Number(resetHeader) * 1000).toLocaleTimeString()}`
      : 'Add a GitHub Personal Access Token to raise your quota to 5,000 requests/hour.';
    return new AppError('RATE_LIMIT', 'GitHub API rate limit exceeded', 429, `${ghMsg}. ${resetHint}`);
  }

  if (status === 401) {
    return new AppError(
      'AUTH_ERROR',
      'GitHub rejected the Personal Access Token',
      401,
      `${ghMsg}. Verify that your token is valid and not expired.`
    );
  }

  if (status === 403) {
    return new AppError(
      'AUTH_ERROR',
      'Access denied to this GitHub resource',
      403,
      `${ghMsg}. Ensure your token includes the "repo" scope for private repositories.`
    );
  }

  if (status === 404) {
    return new AppError(
      'NOT_FOUND',
      'Repository or resource not found on GitHub',
      404,
      `${ghMsg}. If this is a private repository, make sure your PAT is configured.`
    );
  }

  return new AppError('FATAL', 'Failed to communicate with GitHub', status || 500, ghMsg);
}

