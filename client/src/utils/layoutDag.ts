import type { Edge, Node } from '@xyflow/react';
import type { BranchInfo, CommitNodeData, GraphEdgeData } from '@git-pensive/shared';

export type LayoutOrientation = 'vertical' | 'horizontal';

export interface CommitFlowNodeData extends Record<string, unknown> {
  commit: CommitNodeData;
  branchColor: string;
  branchColors: Record<string, string>;
  orientation: LayoutOrientation;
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

  const visibleShaSet = new Set(commits.map((c) => c.sha));
  const hasHighlight = options.highlightedShas.size > 0;

  // Compact occupied lanes so filtered views don't leave huge empty gaps
  const uniqueLanes = Array.from(new Set(commits.map((c) => c.lane))).sort((a, b) => a - b);
  const compactLaneMap = new Map<number, number>();
  uniqueLanes.forEach((lane, idx) => compactLaneMap.set(lane, idx));

  const X_SPACING = options.orientation === 'vertical' ? 310 : 320;
  const Y_SPACING = options.orientation === 'vertical' ? 142 : 160;

  const nodes: Node<CommitFlowNodeData>[] = commits.map((commit, index) => {
    const compactLane = compactLaneMap.get(commit.lane) ?? 0;
    const isHighlighted = options.highlightedShas.has(commit.sha);
    const position =
      options.orientation === 'vertical'
        ? { x: compactLane * X_SPACING, y: index * Y_SPACING }
        : { x: index * X_SPACING, y: compactLane * Y_SPACING };

    return {
      id: commit.sha,
      type: 'commitNode',
      position,
      data: {
        commit,
        branchColor: branchColorMap[commit.primaryBranch] || '#818cf8',
        branchColors: branchColorMap,
        orientation: options.orientation,
        isSelected: options.selectedSha === commit.sha,
        isHighlighted,
        isDimmed: hasHighlight && !isHighlighted,
      },
    };
  });

  const flowEdges: Edge[] = edges
    .filter((e) => visibleShaSet.has(e.source) && visibleShaSet.has(e.target))
    .map((e) => {
      const edgeHighlighted =
        hasHighlight && options.highlightedShas.has(e.source) && options.highlightedShas.has(e.target);
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        type: 'default',
        animated: edgeHighlighted,
        style: {
          stroke: e.color,
          strokeWidth: edgeHighlighted ? 3 : e.isMergeEdge ? 1.8 : 2.2,
          strokeDasharray: e.isMergeEdge && !edgeHighlighted ? '6 4' : undefined,
          opacity: hasHighlight ? (edgeHighlighted ? 1 : 0.16) : 0.88,
        },
      };
    });

  return { nodes, edges: flowEdges };
}

