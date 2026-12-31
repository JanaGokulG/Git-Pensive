import React, { useEffect, useMemo } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type NodeTypes,
} from '@xyflow/react';
import { X } from 'lucide-react';
import type { CommitNodeData, GraphPayload } from '@git-pensive/shared';
import { buildFlowElements, type LayoutOrientation } from '../utils/layoutDag';
import { CommitNode } from './CommitNode';

const nodeTypes: NodeTypes = {
  commitNode: CommitNode,
};

interface GraphCanvasProps {
  graph: GraphPayload;
  filteredCommits: CommitNodeData[];
  orientation: LayoutOrientation;
  selectedSha: string | null;
  focusSha: string | null;
  highlightedShas: Set<string>;
  highlightLabel: string | null;
  onClearHighlight: () => void;
  onSelectCommit: (commit: CommitNodeData) => void;
  darkMode: boolean;
}

function InnerGraphCanvas({
  graph,
  filteredCommits,
  orientation,
  selectedSha,
  focusSha,
  highlightedShas,
  highlightLabel,
  onClearHighlight,
  onSelectCommit,
  darkMode,
}: GraphCanvasProps) {
  const { fitView, setCenter, getNode } = useReactFlow();

  const { nodes, edges } = useMemo(
    () =>
      buildFlowElements(filteredCommits, graph.edges, graph.branches, {
        orientation,
        selectedSha,
        highlightedShas,
      }),
    [filteredCommits, graph.edges, graph.branches, orientation, selectedSha, highlightedShas]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      fitView({ padding: 0.2, duration: 350, maxZoom: 1 });
    }, 60);
    return () => clearTimeout(t);
  }, [graph.repo.id, orientation, fitView]);

  useEffect(() => {
    if (!focusSha) return;
    const node = getNode(focusSha);
    if (node) {
      setCenter(node.position.x + 137, node.position.y + 60, { zoom: 1.05, duration: 480 });
    }
  }, [focusSha, getNode, setCenter]);

  if (filteredCommits.length === 0) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center animate-fade-in-up">
        <p className="font-serif-display text-lg">No commit threads match your filters.</p>
        <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
          Clear the search query or choose another branch in the bar above.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {highlightLabel && (
        <div
          className="animate-fade-in-up absolute left-1/2 top-4 z-10 -translate-x-1/2 flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium shadow-lg"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--accent)',
            color: 'var(--accent)',
          }}
        >
          <span>Marauder’s Path: {highlightLabel}</span>
          <button
            onClick={onClearHighlight}
            className="rounded-full p-0.5 cursor-pointer"
            title="Finite (Clear highlight)"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={(_evt, node) => {
          const found = filteredCommits.find((c) => c.sha === node.id);
          if (found) onSelectCommit(found);
        }}
        minZoom={0.2}
        maxZoom={1.75}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Background color={darkMode ? '#292521' : '#D4CCB9'} gap={24} size={1.1} />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          nodeColor={(n) => (n.data as { branchColor?: string })?.branchColor || '#C8A25A'}
          maskColor={darkMode ? 'rgba(14, 13, 12, 0.72)' : 'rgba(246, 243, 236, 0.72)'}
          style={{ background: darkMode ? '#141210' : '#FFFFFF' }}
        />
      </ReactFlow>
    </div>
  );
}

export function GraphCanvas(props: GraphCanvasProps) {
  return (
    <ReactFlowProvider>
      <InnerGraphCanvas {...props} />
    </ReactFlowProvider>
  );
}
