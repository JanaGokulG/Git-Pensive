import type { Edge, Node } from '@xyflow/react';
import type { BranchInfo, CommitNodeData, GraphEdgeData } from '@git-pensive/shared';

export type LayoutOrientation = 'horizontal' | 'vertical';

export interface CommitFlowNodeData extends Record<string, unknown> {
  commit: CommitNodeData;
  branchColor: string;
  branchColors: Record<string, string>;
  orientation: LayoutOrientation;
  compactLane: number;
  isSelected: boolean;
  isHighlighted: boolean;
  isDimmed: boolean;
}

export function buildFlowElements(
  commits: CommitNodeData[],
  edges: GraphEdgeData[],
  branches: BranchInfo[],
  options: {
    orientation: LayoutOrientation;
    selectedSha: string | null;
    highlightedShas: Set<string>;
  }
): { nodes: Node<CommitFlowNodeData>[]; edges: Edge[] } {
  const branchColorMap: Record<string, string> = {};
  for (const b of branches) {
    branchColorMap[b.name] = b.color;
  }

  // Chronological oldest -> newest so horizontal Map flows left-to-right like a classic Git diagram
  const chronological = [...commits].sort(
    (a, b) => new Date(a.committedAt).getTime() - new Date(b.committedAt).getTime()
  );

  const visibleShaSet = new Set(chronological.map((c) => c.sha));
  const hasHighlight = options.highlightedShas.size > 0;

  // Compact occupied lanes so branches sit neatly stacked (lane 0 = top main line, lane 1 = feature below, etc.)
  const uniqueLanes = Array.from(new Set(chronological.map((c) => c.lane))).sort((a, b) => a - b);
  const compactLaneMap = new Map<number, number>();
  uniqueLanes.forEach((lane, idx) => compactLaneMap.set(lane, idx));

  const STEP_MAIN = 132;
  const STEP_LANE = 112;

  const nodes: Node<CommitFlowNodeData>[] = chronological.map((commit, index) => {
    const compactLane = compactLaneMap.get(commit.lane) ?? 0;
    const isHighlighted = options.highlightedShas.has(commit.sha);

    const position =
      options.orientation === 'horizontal'
        ? { x: index * STEP_MAIN, y: compactLane * STEP_LANE }
        : { x: compactLane * STEP_LANE, y: (chronological.length - 1 - index) * STEP_MAIN };

    return {
      id: commit.sha,
      type: 'commitNode',
      position,
      data: {
        commit,
        branchColor: branchColorMap[commit.primaryBranch] || '#64C5EB',
        branchColors: branchColorMap,
        orientation: options.orientation,
        compactLane,
        isSelected: options.selectedSha === commit.sha,
        isHighlighted,
        isDimmed: hasHighlight && !isHighlighted,
      },
    };
  });

  // In graphEngine, edges are stored child (source) -> parent (target).
  // For left-to-right chronological flow, connect parent (source) -> child (target) so Bezier curves flow left-to-right!
  const flowEdges: Edge[] = edges
    .filter((e) => visibleShaSet.has(e.source) && visibleShaSet.has(e.target))
    .map((e) => {
      const edgeHighlighted =
        hasHighlight && options.highlightedShas.has(e.source) && options.highlightedShas.has(e.target);

      const flowSource = options.orientation === 'horizontal' ? e.target : e.source;
      const flowTarget = options.orientation === 'horizontal' ? e.source : e.target;

      return {
        id: e.id,
        source: flowSource,
        target: flowTarget,
        type: 'default',
        animated: edgeHighlighted,
        style: {
          stroke: edgeHighlighted ? '#E5C07B' : 'var(--border-strong)',
          strokeWidth: edgeHighlighted ? 4 : 3.2,
          strokeDasharray: e.isMergeEdge && !edgeHighlighted ? '7 4' : undefined,
          opacity: hasHighlight ? (edgeHighlighted ? 1 : 0.16) : 0.95,
        },
      };
    });

  return { nodes, edges: flowEdges };
}
