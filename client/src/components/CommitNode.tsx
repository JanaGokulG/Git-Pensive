import React, { memo } from 'react';
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import { ExternalLink, GitBranch, GitMerge, Globe, Split } from 'lucide-react';
import type { CommitFlowNodeData } from '../utils/layoutDag';

function statusDotColor(status: string): string {
  switch (status) {
    case 'success':
      return '#5EA37A';
    case 'in_progress':
    case 'pending':
    case 'queued':
      return '#C8A25A';
    case 'failure':
    case 'error':
      return '#C9645B';
    default:
      return '#8A8277';
  }
}

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d`;
  return new Date(iso).toLocaleDateString();
}

export const CommitNode = memo(({ data }: NodeProps<Node<CommitFlowNodeData>>) => {
  const { commit, branchColor, branchColors, orientation, isSelected, isHighlighted, isDimmed } = data;
  const isVertical = orientation === 'vertical';

  return (
    <div
      className="group relative w-[274px] rounded-lg border px-3.5 py-2.5 transition-all duration-150 cursor-pointer"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: isSelected
          ? 'var(--accent)'
          : isHighlighted
            ? '#C8A25A'
            : 'var(--border-hairline)',
        boxShadow: isSelected
          ? '0 0 0 1px var(--accent), 0 10px 24px rgba(0,0,0,0.22)'
          : '0 2px 8px rgba(0,0,0,0.12)',
        opacity: isDimmed ? 0.25 : 1,
      }}
    >
      {/* Branch color index bar */}
      <div
        className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r"
        style={{ backgroundColor: branchColor }}
      />

      <Handle
        type="target"
        position={isVertical ? Position.Top : Position.Left}
        className="!h-1.5 !w-1.5 !border-0"
        style={{ background: 'var(--border-strong)' }}
      />
      <Handle
        type="source"
        position={isVertical ? Position.Bottom : Position.Right}
        className="!h-1.5 !w-1.5 !border-0"
        style={{ background: 'var(--border-strong)' }}
      />

      {/* Top metadata row */}
      <div className="flex items-center justify-between gap-2 pl-1.5">
        <div className="flex items-center gap-1.5">
          <span
            className="font-mono text-[11px] font-medium px-1.5 py-0.5 rounded"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--accent)',
            }}
          >
            {commit.shortSha}
          </span>
          {commit.isMerge && (
            <span title="Merge commit" style={{ color: '#A584C4' }}>
              <GitMerge className="h-3.5 w-3.5" />
            </span>
          )}
          {commit.isDivergence && (
            <span title="Branch divergence point" style={{ color: 'var(--accent)' }}>
              <Split className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
        <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
          {relativeTime(commit.committedAt)}
        </span>
      </div>

      {/* Branch HEAD tags */}
      {commit.headBranches.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1 pl-1.5">
          {commit.headBranches.slice(0, 3).map((bName) => {
            const color = branchColors[bName] || branchColor;
            return (
              <span
                key={bName}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#141210]"
                style={{ backgroundColor: color }}
              >
                <GitBranch className="h-2.5 w-2.5" />
                <span className="max-w-[115px] truncate">{bName}</span>
              </span>
            );
          })}
          {commit.headBranches.length > 3 && (
            <span
              className="rounded px-1.5 py-0.5 font-mono text-[10px]"
              style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
            >
              +{commit.headBranches.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Commit title */}
      <p
        className="mt-1.5 pl-1.5 text-xs font-medium leading-snug line-clamp-2"
        style={{ color: 'var(--text-primary)' }}
        title={commit.message}
      >
        {commit.summary}
      </p>

      {/* Author row */}
      <div className="mt-2 flex items-center justify-between gap-2 pl-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {commit.authorAvatar ? (
            <img
              src={commit.authorAvatar}
              alt={commit.authorName}
              className="h-4 w-4 rounded-full object-cover"
            />
          ) : (
            <div
              className="h-4 w-4 rounded-full text-[9px] font-semibold flex items-center justify-center"
              style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
            >
              {commit.authorName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <span className="truncate text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            {commit.authorName}
          </span>
        </div>

        {commit.containedInBranches.length > 1 && (
          <span
            className="shrink-0 font-mono text-[10px]"
            style={{ color: 'var(--text-muted)' }}
            title={`Present in: ${commit.containedInBranches.join(', ')}`}
          >
            {commit.containedInBranches.length} br
          </span>
        )}
      </div>

      {/* Live Deployment strip */}
      {commit.deployments.length > 0 && (
        <div
          className="mt-2 flex flex-wrap gap-1.5 border-t pt-2 pl-1.5"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          {commit.deployments.slice(0, 3).map((dep) => {
            const content = (
              <>
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: statusDotColor(dep.status) }}
                />
                <Globe className="h-2.5 w-2.5 opacity-75" />
                <span className="max-w-[95px] truncate">{dep.environment}</span>
                {dep.url && <ExternalLink className="h-2.5 w-2.5 opacity-70" />}
              </>
            );
            return dep.url ? (
              <a
                key={dep.id}
                href={dep.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: 'var(--sage-soft)',
                  borderColor: 'var(--sage)',
                  color: 'var(--sage)',
                }}
                title={`Open ${dep.environment}: ${dep.url}`}
              >
                {content}
              </a>
            ) : (
              <span
                key={dep.id}
                className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                {content}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
});

CommitNode.displayName = 'CommitNode';
