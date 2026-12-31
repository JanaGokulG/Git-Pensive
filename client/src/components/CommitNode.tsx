import React, { memo } from 'react';
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import { ArrowDown, ArrowUp, ExternalLink, Globe } from 'lucide-react';
import type { CommitFlowNodeData } from '../utils/layoutDag';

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
  const {
    commit,
    branchColor,
    branchColors,
    orientation,
    compactLane,
    isSelected,
    isHighlighted,
    isDimmed,
  } = data;

  const isHorizontal = orientation === 'horizontal';
  const hasHead = commit.headBranches.length > 0;
  const hasDeployment = commit.deployments.length > 0;

  // Place callout box above for lane 0 (top trunk) and below for lower feature lanes, matching the Git diagram!
  const topCallout =
    hasHead && compactLane === 0
      ? {
          label: `${commit.headBranches[0]} tip`,
          extra: commit.headBranches.length > 1 ? `+${commit.headBranches.length - 1}` : null,
          color: branchColors[commit.headBranches[0]] || branchColor,
        }
      : commit.isMerge && !hasHead
        ? {
            label: 'Merge commit',
            extra: null,
            color: branchColor,
          }
        : null;

  const bottomCallout =
    hasHead && compactLane > 0
      ? {
          type: 'branch' as const,
          label: `${commit.headBranches[0]} tip`,
          extra: commit.headBranches.length > 1 ? `+${commit.headBranches.length - 1}` : null,
          color: branchColors[commit.headBranches[0]] || branchColor,
        }
      : hasDeployment
        ? {
            type: 'deployment' as const,
            label: commit.deployments[0].environment,
            url: commit.deployments[0].url,
            color: '#3DD6B5',
          }
        : commit.isDivergence && !hasHead
          ? {
              type: 'base' as const,
              label: 'Common base',
              color: branchColor,
            }
          : null;

  return (
    <div
      className="group relative flex items-center justify-center cursor-pointer"
      style={{
        width: 44,
        height: 44,
        opacity: isDimmed ? 0.22 : 1,
      }}
    >
      {/* Connection handles centered on the circle edges */}
      <Handle
        type="target"
        position={isHorizontal ? Position.Left : Position.Top}
        className="!h-2 !w-2 !border-0 !bg-transparent"
      />
      <Handle
        type="source"
        position={isHorizontal ? Position.Right : Position.Bottom}
        className="!h-2 !w-2 !border-0 !bg-transparent"
      />

      {/* TOP CALLOUT BOX WITH DOWNWARD ARROW (like "Master tip" / "New merge commit") */}
      {topCallout && (
        <div className="pointer-events-none absolute bottom-[48px] left-1/2 -translate-x-1/2 flex flex-col items-center">
          <div
            className="whitespace-nowrap rounded-md border-2 px-2.5 py-1 text-[11px] font-semibold shadow-md"
            style={{
              backgroundColor: topCallout.color,
              borderColor: '#081119',
              color: '#081119',
            }}
          >
            {topCallout.label}
            {topCallout.extra && <span className="ml-1 opacity-75">{topCallout.extra}</span>}
          </div>
          <ArrowDown className="h-4 w-4 -mt-0.5" style={{ color: 'var(--text-secondary)' }} />
        </div>
      )}

      {/* CIRCULAR COMMIT NODE (matching the attached diagram) */}
      <div
        className="relative flex h-10 w-10 items-center justify-center rounded-full border-[3px] transition-transform duration-150 group-hover:scale-110"
        style={{
          backgroundColor: branchColor,
          borderColor: isSelected ? '#E5C07B' : isHighlighted ? '#E5C07B' : '#0B1622',
          boxShadow: isSelected
            ? '0 0 0 4px rgba(229, 192, 123, 0.35), 0 6px 18px rgba(0,0,0,0.4)'
            : hasDeployment
              ? '0 0 0 3px rgba(61, 214, 181, 0.32), 0 4px 12px rgba(0,0,0,0.3)'
              : '0 4px 10px rgba(0,0,0,0.28)',
        }}
      >
        {commit.isMerge && (
          <span
            className="h-3.5 w-3.5 rounded-full border-2"
            style={{ borderColor: '#081119', backgroundColor: 'rgba(255,255,255,0.45)' }}
          />
        )}
      </div>

      {/* BOTTOM CALLOUT BOX WITH UPWARD ARROW (like "Common base" / "Feature tip" / Live Portkey) */}
      {bottomCallout && (
        <div className="absolute top-[48px] left-1/2 -translate-x-1/2 flex flex-col items-center">
          <ArrowUp
            className="pointer-events-none h-4 w-4 -mb-0.5"
            style={{ color: 'var(--text-secondary)' }}
          />
          {bottomCallout.type === 'deployment' && bottomCallout.url ? (
            <a
              href={bottomCallout.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border-2 px-2.5 py-1 text-[11px] font-semibold shadow-md transition-opacity hover:opacity-85"
              style={{
                backgroundColor: bottomCallout.color,
                borderColor: '#081119',
                color: '#081119',
              }}
              title={`Portkey → Open ${bottomCallout.label}`}
            >
              <Globe className="h-3 w-3" />
              {bottomCallout.label}
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          ) : (
            <div
              className="pointer-events-none whitespace-nowrap rounded-md border-2 px-2.5 py-1 text-[11px] font-semibold shadow-md"
              style={{
                backgroundColor: bottomCallout.color,
                borderColor: '#081119',
                color: '#081119',
              }}
            >
              {bottomCallout.label}
              {'extra' in bottomCallout && bottomCallout.extra && (
                <span className="ml-1 opacity-75">{bottomCallout.extra}</span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Subtle floating hover tooltip for full commit details */}
      <div
        className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-[82px] left-1/2 -translate-x-1/2 z-50 w-56 rounded-lg border px-3 py-2 shadow-xl"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-strong)',
          display: topCallout ? 'none' : undefined,
        }}
      >
        <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
          <span style={{ color: 'var(--accent)' }}>{commit.shortSha}</span>
          <span style={{ color: 'var(--text-muted)' }}>{relativeTime(commit.committedAt)}</span>
        </div>
        <p
          className="mt-0.5 truncate text-[11px] font-medium"
          style={{ color: 'var(--text-primary)' }}
        >
          {commit.summary}
        </p>
        <p className="truncate text-[10px]" style={{ color: 'var(--text-secondary)' }}>
          {commit.authorName}
        </p>
      </div>
    </div>
  );
});

CommitNode.displayName = 'CommitNode';
