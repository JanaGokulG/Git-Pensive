import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  Globe,
  Plus,
  Split,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type { BranchInfo, CommitNodeData } from '@git-pensive/shared';
import { WIZARD_SPRING } from './AmbientMotes';
import { PensieveVortex } from './MagicEffects';

interface InspectorDrawerProps {
  commit: CommitNodeData | null;
  branches: BranchInfo[];
  onClose: () => void;
  onAddDeployment: (commit: CommitNodeData) => void;
  onDeleteDeployment: (deploymentId: number) => void;
}

export function InspectorDrawer({
  commit,
  branches,
  onClose,
  onAddDeployment,
  onDeleteDeployment,
}: InspectorDrawerProps) {
  const [copied, setCopied] = useState(false);
  const branchColors = new Map(branches.map((b) => [b.name, b.color]));

  const handleCopySha = async () => {
    if (!commit) return;
    try {
      await navigator.clipboard.writeText(commit.sha);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <AnimatePresence>
      {commit && (
        <motion.aside
          key="pensieve-inspector"
          initial={{ x: '100%', opacity: 0.4 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={WIZARD_SPRING}
          className="fixed right-0 top-14 bottom-0 z-30 w-full max-w-[390px] border-l shadow-2xl flex flex-col"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between border-b px-5 py-3.5"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center gap-2">
              <PensieveVortex className="h-5 w-5" />
              <span
                className="text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: 'var(--text-muted)' }}
              >
                Pensieve Memory
              </span>
            </div>
            <button
              onClick={onClose}
              className="rounded-md p-1.5 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Close inspector"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={handleCopySha}
                  className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--accent)',
                  }}
                  title="Copy full SHA"
                >
                  {commit.shortSha}
                  {copied ? (
                    <Check className="h-3 w-3" style={{ color: 'var(--sage)' }} />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
                <a
                  href={commit.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  View on GitHub
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <h3 className="text-sm font-semibold leading-snug whitespace-pre-wrap break-words">
                {commit.message}
              </h3>

              <div
                className="flex flex-wrap items-center gap-2 text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                {commit.authorAvatar && (
                  <img
                    src={commit.authorAvatar}
                    alt={commit.authorName}
                    className="h-5 w-5 rounded-full"
                  />
                )}
                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                  {commit.authorName}
                </span>
                <span>·</span>
                <span className="font-mono text-[11px]">
                  {new Date(commit.committedAt).toLocaleString()}
                </span>
              </div>

              {(commit.isMerge || commit.isDivergence) && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {commit.isMerge && (
                    <span
                      className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium"
                      style={{ borderColor: '#B392F0', color: '#B392F0' }}
                    >
                      <GitMerge className="h-3 w-3" />
                      Merge ({commit.parentShas.length} parents)
                    </span>
                  )}
                  {commit.isDivergence && (
                    <span
                      className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium"
                      style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
                    >
                      <Split className="h-3 w-3" />
                      Divergence ({commit.childShas.length} paths)
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* CI/CD Check Status */}
            {commit.ciStatus && (
              <div
                className="space-y-2 border-t pt-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h4
                  className="text-[10px] font-semibold uppercase tracking-widest"
                  style={{ color: 'var(--text-muted)' }}
                >
                  CI/CD Checks
                </h4>
                <div
                  className="flex items-center justify-between gap-2 rounded-lg border p-3"
                  style={{
                    backgroundColor:
                      commit.ciStatus === 'success'
                        ? 'var(--sage-soft)'
                        : commit.ciStatus === 'failure'
                          ? 'var(--crimson-soft)'
                          : 'var(--accent-soft)',
                    borderColor:
                      commit.ciStatus === 'success'
                        ? 'var(--sage)'
                        : commit.ciStatus === 'failure'
                          ? 'var(--crimson)'
                          : 'var(--accent)',
                  }}
                >
                  <div className="flex items-center gap-2 text-xs font-medium">
                    {commit.ciStatus === 'success' ? (
                      <CheckCircle2 className="h-4 w-4" style={{ color: 'var(--sage)' }} />
                    ) : commit.ciStatus === 'failure' ? (
                      <XCircle className="h-4 w-4" style={{ color: 'var(--crimson)' }} />
                    ) : (
                      <Clock className="h-4 w-4 animate-pulse" style={{ color: 'var(--accent)' }} />
                    )}
                    <span>{commit.ciSummary || commit.ciStatus}</span>
                  </div>
                  {commit.ciUrl && (
                    <a
                      href={commit.ciUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium hover:underline"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Details
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Linked Pull Requests */}
            {commit.pullRequests.length > 0 && (
              <div
                className="space-y-2 border-t pt-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h4
                  className="text-[10px] font-semibold uppercase tracking-widest"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Linked Pull Requests
                </h4>
                <div className="space-y-2">
                  {commit.pullRequests.map((pr) => (
                    <a
                      key={pr.number}
                      href={pr.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-lg border p-3 transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          <GitPullRequest className="h-3.5 w-3.5" style={{ color: '#B392F0' }} />
                          <span className="font-mono" style={{ color: '#B392F0' }}>
                            #{pr.number}
                          </span>
                          <span
                            className="rounded px-1.5 py-0.5 text-[9px] uppercase"
                            style={{
                              backgroundColor:
                                pr.state === 'merged'
                                  ? 'rgba(179, 146, 240, 0.16)'
                                  : pr.state === 'open'
                                    ? 'var(--sage-soft)'
                                    : 'var(--crimson-soft)',
                              color:
                                pr.state === 'merged'
                                  ? '#B392F0'
                                  : pr.state === 'open'
                                    ? 'var(--sage)'
                                    : 'var(--crimson)',
                            }}
                          >
                            {pr.draft ? 'draft' : pr.state}
                          </span>
                        </div>
                        <ExternalLink
                          className="h-3 w-3 shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                        />
                      </div>
                      <p className="mt-1 text-xs font-medium line-clamp-2">{pr.title}</p>
                      <p
                        className="mt-1 font-mono text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {pr.headRef} → {pr.baseRef}
                      </p>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Branch Reachability */}
            <div
              className="space-y-2 border-t pt-4"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <h4
                className="text-[10px] font-semibold uppercase tracking-widest"
                style={{ color: 'var(--text-muted)' }}
              >
                Branch Reachability
              </h4>
              {commit.containedInBranches.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Not reachable from any tracked branch head.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {commit.containedInBranches.map((bName) => {
                    const isHead = commit.headBranches.includes(bName);
                    const color = branchColors.get(bName) || '#64C5EB';
                    return (
                      <span
                        key={bName}
                        className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px]"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-hairline)',
                        }}
                      >
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                        <GitBranch className="h-3 w-3 opacity-60" />
                        {bName}
                        {isHead && (
                          <span
                            className="rounded px-1 text-[9px] font-semibold"
                            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                          >
                            HEAD
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Linked Deployments */}
            <div
              className="space-y-2.5 border-t pt-4"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center justify-between">
                <h4
                  className="text-[10px] font-semibold uppercase tracking-widest"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Live Portkeys
                </h4>
                <button
                  onClick={() => onAddDeployment(commit)}
                  className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent)',
                    color: 'var(--accent)',
                  }}
                >
                  <Plus className="h-3 w-3" />
                  Link URL
                </button>
              </div>

              {commit.deployments.length === 0 ? (
                <div
                  className="rounded-lg border border-dashed p-4 text-center"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    No Portkeys mapped to this commit yet.
                  </p>
                  <button
                    onClick={() => onAddDeployment(commit)}
                    className="mt-2 text-xs font-medium hover:underline cursor-pointer"
                    style={{ color: 'var(--accent)' }}
                  >
                    + Attach a custom preview or environment URL
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {commit.deployments.map((dep) => (
                    <div
                      key={dep.id}
                      className="rounded-lg border p-3 space-y-1.5"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Globe className="h-3.5 w-3.5" style={{ color: 'var(--sage)' }} />
                          <span className="text-xs font-semibold">{dep.environment}</span>
                          <span
                            className="rounded px-1.5 py-0.5 font-mono text-[10px] uppercase"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--text-muted)',
                            }}
                          >
                            {dep.source}
                          </span>
                        </div>
                        {dep.source === 'manual' && (
                          <button
                            onClick={() => onDeleteDeployment(dep.id)}
                            className="rounded p-1 cursor-pointer"
                            style={{ color: 'var(--text-muted)' }}
                            title="Remove manual link"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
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
                      <div
                        className="flex items-center justify-between font-mono text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span className="capitalize">{dep.status.replace('_', ' ')}</span>
                        <span>{new Date(dep.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Parents */}
            {commit.parentShas.length > 0 && (
              <div
                className="space-y-1.5 border-t pt-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h4
                  className="text-[10px] font-semibold uppercase tracking-widest"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Parent Commits
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {commit.parentShas.map((p) => (
                    <span
                      key={p}
                      className="rounded border px-2 py-0.5 font-mono text-[11px]"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {p.slice(0, 7)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
