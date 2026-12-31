import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  ExternalLink,
  GitBranch,
  Globe,
  Plus,
  Trash2,
} from 'lucide-react';
import type { GraphPayload } from '@git-pensive/shared';

interface EnvironmentsViewProps {
  graph: GraphPayload;
  onLocateCommit: (sha: string) => void;
  onOpenAddModal: () => void;
  onDeleteDeployment: (deploymentId: number) => void;
}

export function EnvironmentsView({
  graph,
  onLocateCommit,
  onOpenAddModal,
  onDeleteDeployment,
}: EnvironmentsViewProps) {
  const { environments } = graph;

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-5xl space-y-5 animate-fade-in-up">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-2xl">Live Environments</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Auto-synced from GitHub Deployments (Vercel, Netlify, Actions) plus your custom links.
            </p>
          </div>
          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            Link Custom Environment
          </button>
        </div>

        {environments.length === 0 ? (
          <div
            className="rounded-xl border border-dashed p-12 text-center space-y-3"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
          >
            <div
              className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--accent)' }}
            >
              <Globe className="h-5 w-5" />
            </div>
            <h3 className="font-serif-display text-lg">No Portkeys linked yet</h3>
            <p className="mx-auto max-w-md text-xs" style={{ color: 'var(--text-secondary)' }}>
              This repository hasn’t reported GitHub Deployments yet. Attach a live URL to any
              branch or commit to jump straight to Staging, QA, or Preview.
            </p>
            <button
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              Link Environment URL
            </button>
          </div>
        ) : (
          <div
            className="overflow-hidden rounded-xl border divide-y"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {environments.map((env, idx) => {
              const dep = env.latestDeployment;
              return (
                <div
                  key={env.environment}
                  style={{
                    animationDelay: `${idx * 40}ms`,
                    borderColor: 'var(--border-hairline)',
                  }}
                  className="animate-fade-in-up flex flex-wrap items-center justify-between gap-4 p-4"
                >
                  <div className="min-w-[220px] flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{env.environment}</span>
                      <span
                        className="rounded px-1.5 py-0.5 font-mono text-[10px] uppercase"
                        style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)' }}
                      >
                        {dep.source}
                      </span>
                      {env.isStale ? (
                        <span
                          title="Time-Turner needed — this live environment is behind branch HEAD."
                          className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            borderColor: 'var(--accent)',
                            color: 'var(--accent)',
                          }}
                        >
                          <AlertTriangle className="h-3 w-3" />
                          Time-Turner · {env.commitsBehindHead} behind HEAD
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: 'var(--sage-soft)',
                            borderColor: 'var(--sage)',
                            color: 'var(--sage)',
                          }}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Up to date
                        </span>
                      )}
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-3 font-mono text-[11px]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <span style={{ color: 'var(--accent)' }}>{dep.commitSha.slice(0, 7)}</span>
                      {dep.branchName && (
                        <span className="inline-flex items-center gap-1">
                          <GitBranch className="h-3 w-3" />
                          {dep.branchName}
                        </span>
                      )}
                      <span>{new Date(dep.updatedAt).toLocaleString()}</span>
                    </div>

                    {dep.url && (
                      <a
                        href={dep.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs hover:underline break-all"
                        style={{ color: 'var(--accent)' }}
                      >
                        {dep.url}
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onLocateCommit(dep.commitSha)}
                      className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                      style={{
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--bg-surface)',
                      }}
                    >
                      <Crosshair className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                      Locate on Graph
                    </button>
                    {dep.url && (
                      <a
                        href={dep.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium"
                        style={{
                          backgroundColor: 'var(--sage-soft)',
                          borderColor: 'var(--sage)',
                          color: 'var(--sage)',
                        }}
                      >
                        Open Live
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {dep.source === 'manual' && (
                      <button
                        onClick={() => onDeleteDeployment(dep.id)}
                        className="rounded-lg p-1.5 cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                        title="Delete manual environment"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
