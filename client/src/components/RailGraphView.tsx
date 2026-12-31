import React, { useEffect, useMemo, useRef } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  GitMerge,
  GitPullRequest,
  Globe,
  Split,
  X,
  XCircle,
} from 'lucide-react';
import type { CommitNodeData, GraphPayload } from '@git-pensive/shared';

interface RailGraphViewProps {
  graph: GraphPayload;
  filteredCommits: CommitNodeData[];
  selectedSha: string | null;
  focusSha: string | null;
  selectedBranch: string;
  onSelectBranch: (branch: string) => void;
  highlightedShas: Set<string>;
  highlightLabel: string | null;
  onClearHighlight: () => void;
  onSelectCommit: (commit: CommitNodeData) => void;
}

const ROW_HEIGHT = 56;
const LANE_WIDTH = 26;
const GRAPH_PADDING_X = 22;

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
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function RailGraphView({
  graph,
  filteredCommits,
  selectedSha,
  focusSha,
  selectedBranch,
  onSelectBranch,
  highlightedShas,
  highlightLabel,
  onClearHighlight,
  onSelectCommit,
}: RailGraphViewProps) {
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const branchColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of graph.branches) {
      map.set(b.name, b.color);
    }
    return map;
  }, [graph.branches]);

  // Compact lanes so there are never empty horizontal gaps when filtering
  const { laneBySha, rowIndexBySha, laneCount } = useMemo(() => {
    const uniqueLanes = Array.from(new Set(filteredCommits.map((c) => c.lane))).sort(
      (a, b) => a - b
    );
    const compactMap = new Map<number, number>();
    uniqueLanes.forEach((l, idx) => compactMap.set(l, idx));

    const lBySha = new Map<string, number>();
    const rBySha = new Map<string, number>();
    filteredCommits.forEach((c, idx) => {
      lBySha.set(c.sha, compactMap.get(c.lane) ?? 0);
      rBySha.set(c.sha, idx);
    });

    return {
      laneBySha: lBySha,
      rowIndexBySha: rBySha,
      laneCount: Math.max(uniqueLanes.length, 1),
    };
  }, [filteredCommits]);

  // Scroll smoothly to focused commit (e.g., from Environments -> "Locate on Graph")
  useEffect(() => {
    if (!focusSha) return;
    const el = rowRefs.current.get(focusSha);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [focusSha]);

  const svgWidth = Math.max(84, GRAPH_PADDING_X * 2 + (laneCount - 1) * LANE_WIDTH + 12);
  const svgHeight = filteredCommits.length * ROW_HEIGHT;
  const hasHighlight = highlightedShas.size > 0;

  // Compute smooth cubic-Bezier SVG rail paths
  const railPaths = useMemo(() => {
    const paths: Array<{
      id: string;
      d: string;
      color: string;
      isMerge: boolean;
      highlighted: boolean;
      dimmed: boolean;
    }> = [];

    for (const edge of graph.edges) {
      const fromRow = rowIndexBySha.get(edge.source);
      const toRow = rowIndexBySha.get(edge.target);
      if (fromRow === undefined || toRow === undefined) continue;

      const fromLane = laneBySha.get(edge.source) ?? 0;
      const toLane = laneBySha.get(edge.target) ?? 0;

      const x1 = GRAPH_PADDING_X + fromLane * LANE_WIDTH;
      const y1 = fromRow * ROW_HEIGHT + ROW_HEIGHT / 2;
      const x2 = GRAPH_PADDING_X + toLane * LANE_WIDTH;
      const y2 = toRow * ROW_HEIGHT + ROW_HEIGHT / 2;

      let d: string;
      if (x1 === x2) {
        d = `M ${x1} ${y1} L ${x2} ${y2}`;
      } else {
        // Graceful subway-map S-curve
        const dy = Math.abs(y2 - y1);
        const curveOffset = Math.min(dy * 0.5, 42);
        d = `M ${x1} ${y1} C ${x1} ${y1 + curveOffset}, ${x2} ${y2 - curveOffset}, ${x2} ${y2}`;
      }

      const edgeHighlighted =
        hasHighlight && highlightedShas.has(edge.source) && highlightedShas.has(edge.target);

      paths.push({
        id: edge.id,
        d,
        color: edge.color,
        isMerge: edge.isMergeEdge,
        highlighted: edgeHighlighted,
        dimmed: hasHighlight && !edgeHighlighted,
      });
    }

    return paths;
  }, [graph.edges, rowIndexBySha, laneBySha, hasHighlight, highlightedShas]);

  return (
    <div
      className="flex h-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Interactive Branch Legend Strip */}
      <div
        className="flex shrink-0 items-center justify-between gap-3 border-b px-5 py-2.5 overflow-x-auto"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-center gap-1.5 flex-nowrap">
          <button
            onClick={() => onSelectBranch('ALL')}
            className="shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: selectedBranch === 'ALL' ? 'var(--accent-soft)' : 'transparent',
              borderColor: selectedBranch === 'ALL' ? 'var(--accent)' : 'var(--border-hairline)',
              color: selectedBranch === 'ALL' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            All Branches ({graph.branches.length})
          </button>
          {graph.branches.map((b) => {
            const active = selectedBranch === b.name;
            return (
              <button
                key={b.name}
                onClick={() => onSelectBranch(active ? 'ALL' : b.name)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                  borderColor: active ? b.color : 'var(--border-hairline)',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
                title={`Filter rail to ${b.name} (${b.headSha.slice(0, 7)})`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: b.color }}
                />
                <span>{b.name}</span>
                {b.isDefault && (
                  <span
                    className="rounded px-1 text-[9px] uppercase"
                    style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)' }}
                  >
                    default
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div
          className="hidden xl:flex shrink-0 items-center gap-3 font-mono text-[10px]"
          style={{ color: 'var(--text-muted)' }}
        >
          <span>{filteredCommits.length} commits</span>
          <span>·</span>
          <span>{graph.environments.length} live envs</span>
        </div>
      </div>

      {/* Comparison highlight banner */}
      {highlightLabel && (
        <div
          className="animate-fade-in-up flex shrink-0 items-center justify-between border-b px-5 py-2 text-xs"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent)',
            color: 'var(--accent)',
          }}
        >
          <span>
            Marauder’s Path active: highlighting divergence between{' '}
            <strong className="font-mono">{highlightLabel}</strong>
          </span>
          <button
            onClick={onClearHighlight}
            className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium cursor-pointer"
            style={{ borderColor: 'var(--accent)' }}
          >
            <X className="h-3 w-3" />
            Finite (Clear)
          </button>
        </div>
      )}

      {/* Main Scrollable Rail + Commit Rows */}
      {filteredCommits.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center animate-fade-in-up">
          <p className="font-serif-display text-xl">Nothing revealed by that spell.</p>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            Clear your search or select another branch from the legend above.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-auto">
          <div className="relative min-w-[680px]">
            {/* Continuous SVG Rail Layer */}
            <svg
              width={svgWidth}
              height={svgHeight}
              className="pointer-events-none absolute left-0 top-0 z-10"
              aria-hidden="true"
            >
              {/* Curved branch & merge paths */}
              {railPaths.map((p) => (
                <path
                  key={p.id}
                  d={p.d}
                  fill="none"
                  stroke={p.color}
                  strokeWidth={p.highlighted ? 3 : 2.1}
                  strokeDasharray={p.isMerge && !p.highlighted ? '5 4' : undefined}
                  strokeLinecap="round"
                  opacity={p.dimmed ? 0.16 : 0.9}
                />
              ))}

              {/* Commit Nodes on the rails */}
              {filteredCommits.map((commit, idx) => {
                const lane = laneBySha.get(commit.sha) ?? 0;
                const cx = GRAPH_PADDING_X + lane * LANE_WIDTH;
                const cy = idx * ROW_HEIGHT + ROW_HEIGHT / 2;
                const color = branchColorMap.get(commit.primaryBranch) || '#C8A25A';
                const isHead = commit.headBranches.length > 0;
                const isSelected = selectedSha === commit.sha;
                const isHighlighted = highlightedShas.has(commit.sha);
                const dimmed = hasHighlight && !isHighlighted;

                return (
                  <g key={commit.sha} opacity={dimmed ? 0.2 : 1}>
                    {/* Outer halo for HEAD, selected, or deployed commits */}
                    {(isHead || isSelected || commit.deployments.length > 0) && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isSelected ? 10 : 8.5}
                        fill="none"
                        stroke={isSelected ? '#C8A25A' : color}
                        strokeWidth={isSelected ? 1.8 : 1.2}
                        strokeOpacity={isSelected ? 0.9 : 0.45}
                      />
                    )}

                    {/* Merge commit double-node or standard node */}
                    {commit.isMerge ? (
                      <>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={6}
                          fill="var(--bg-canvas)"
                          stroke={color}
                          strokeWidth={2.2}
                        />
                        <circle cx={cx} cy={cy} r={2.3} fill={color} />
                      </>
                    ) : (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isHead ? 5.5 : 4.5}
                        fill={color}
                        stroke="var(--bg-canvas)"
                        strokeWidth={2}
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Aligned Commit Rows */}
            <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
              {filteredCommits.map((commit) => {
                const isSelected = selectedSha === commit.sha;
                const isHighlighted = highlightedShas.has(commit.sha);
                const dimmed = hasHighlight && !isHighlighted;
                const primaryColor = branchColorMap.get(commit.primaryBranch) || '#C8A25A';

                return (
                  <div
                    key={commit.sha}
                    ref={(el) => {
                      if (el) rowRefs.current.set(commit.sha, el);
                      else rowRefs.current.delete(commit.sha);
                    }}
                    onClick={() => onSelectCommit(commit)}
                    className="group flex items-center gap-3 pr-5 transition-colors cursor-pointer"
                    style={{
                      height: ROW_HEIGHT,
                      paddingLeft: svgWidth + 8,
                      backgroundColor: isSelected
                        ? 'var(--bg-elevated)'
                        : isHighlighted
                          ? 'var(--accent-soft)'
                          : 'transparent',
                      borderColor: 'var(--border-hairline)',
                      opacity: dimmed ? 0.35 : 1,
                    }}
                  >
                    {/* Branch HEAD pills */}
                    {commit.headBranches.length > 0 && (
                      <div className="flex shrink-0 items-center gap-1">
                        {commit.headBranches.slice(0, 2).map((bName) => {
                          const bColor = branchColorMap.get(bName) || primaryColor;
                          return (
                            <span
                              key={bName}
                              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#141210]"
                              style={{ backgroundColor: bColor }}
                            >
                              <GitBranch className="h-2.5 w-2.5" />
                              <span className="max-w-[110px] truncate">{bName}</span>
                            </span>
                          );
                        })}
                        {commit.headBranches.length > 2 && (
                          <span
                            className="rounded px-1.5 py-0.5 font-mono text-[10px]"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            +{commit.headBranches.length - 2}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Commit message + topology icons */}
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      {commit.isMerge && (
                        <span title="Merge commit" style={{ color: '#A594C8' }}>
                          <GitMerge className="h-3.5 w-3.5 shrink-0" />
                        </span>
                      )}
                      {commit.isDivergence && (
                        <span title="Branch divergence point" style={{ color: 'var(--accent)' }}>
                          <Split className="h-3.5 w-3.5 shrink-0" />
                        </span>
                      )}
                      <span
                        className="truncate text-[13px] font-medium"
                        style={{ color: 'var(--text-primary)' }}
                        title={commit.message}
                      >
                        {commit.summary}
                      </span>
                      {commit.pullRequests.slice(0, 1).map((pr) => (
                        <a
                          key={pr.number}
                          href={pr.htmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] hover:opacity-80"
                          style={{
                            borderColor: 'var(--border-strong)',
                            color: '#B392F0',
                            backgroundColor: 'var(--bg-surface)',
                          }}
                          title={`PR #${pr.number}: ${pr.title}`}
                        >
                          <GitPullRequest className="h-2.5 w-2.5" />#{pr.number}
                        </a>
                      ))}
                      {commit.ciStatus && (
                        <span
                          title={commit.ciSummary || `CI: ${commit.ciStatus}`}
                          className="shrink-0"
                        >
                          {commit.ciStatus === 'success' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--sage)' }} />
                          ) : commit.ciStatus === 'failure' ? (
                            <XCircle className="h-3.5 w-3.5" style={{ color: 'var(--crimson)' }} />
                          ) : (
                            <Clock className="h-3.5 w-3.5 animate-pulse" style={{ color: 'var(--accent)' }} />
                          )}
                        </span>
                      )}
                    </div>

                    {/* Inline Live Deployment Portkeys */}
                    {commit.deployments.length > 0 && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        {commit.deployments.slice(0, 2).map((dep) =>
                          dep.url ? (
                            <a
                              key={dep.id}
                              href={dep.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-opacity hover:opacity-80"
                              style={{
                                backgroundColor: 'var(--sage-soft)',
                                borderColor: 'var(--sage)',
                                color: 'var(--sage)',
                              }}
                              title={`Portkey → Open ${dep.environment}: ${dep.url}`}
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: statusDotColor(dep.status) }}
                              />
                              <Globe className="h-3 w-3" />
                              <span className="max-w-[90px] truncate">{dep.environment}</span>
                              <ExternalLink className="h-2.5 w-2.5 opacity-75" />
                            </a>
                          ) : (
                            <span
                              key={dep.id}
                              className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium"
                              style={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-hairline)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: statusDotColor(dep.status) }}
                              />
                              {dep.environment}
                            </span>
                          )
                        )}
                      </div>
                    )}

                    {/* Author + SHA + Time */}
                    <div className="flex shrink-0 items-center gap-3">
                      <div className="hidden sm:flex items-center gap-1.5 w-32 justify-end">
                        {commit.authorAvatar ? (
                          <img
                            src={commit.authorAvatar}
                            alt={commit.authorName}
                            className="h-4 w-4 rounded-full shrink-0"
                          />
                        ) : (
                          <div
                            className="h-4 w-4 rounded-full text-[9px] font-semibold flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {commit.authorName.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <span
                          className="truncate text-[11px]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {commit.authorName}
                        </span>
                      </div>

                      <span
                        className="w-16 text-right font-mono text-[11px]"
                        style={{ color: 'var(--accent)' }}
                      >
                        {commit.shortSha}
                      </span>

                      <span
                        className="w-16 text-right font-mono text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {relativeTime(commit.committedAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

