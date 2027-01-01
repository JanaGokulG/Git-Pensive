import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  ExternalLink,
  GitPullRequest,
  Globe,
  Hand,
  Lock,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { CommitNodeData, GraphPayload } from '@git-pensive/shared';
import type { LayoutOrientation } from '../utils/layoutDag';
import { WIZARD_SPRING } from './AmbientMotes';
import { LumosSparkOverlay, type SparkBurst } from './MagicEffects';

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

type MapDensityMode = '25' | '50' | 'milestones' | 'all';

const NODE_RADIUS = 19;
const ARROW_GAP = NODE_RADIUS + 10;
const STEP_X = 162;
const STEP_Y = 122;
const BAND_GAP = 186;
const PAD_X = 148;
const PAD_Y = 132;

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

export function GraphCanvas({
  graph,
  filteredCommits,
  selectedSha,
  focusSha,
  highlightedShas,
  highlightLabel,
  onClearHighlight,
  onSelectCommit,
}: GraphCanvasProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [containerWidth, setContainerWidth] = useState(1060);
  const [density, setDensity] = useState<MapDensityMode>('25');
  const [hoveredSha, setHoveredSha] = useState<string | null>(null);
  const [bursts, setBursts] = useState<SparkBurst[]>([]);
  const [dragEnabled, setDragEnabled] = useState(true);
  const [nodeOffsets, setNodeOffsets] = useState<Record<string, { dx: number; dy: number }>>({});
  const [draggingSha, setDraggingSha] = useState<string | null>(null);
  const dragRef = useRef<{
    sha: string;
    pointerId: number;
    startX: number;
    startY: number;
    origDx: number;
    origDy: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef<string | null>(null);

  // Reset to clean Latest 25 when switching repositories
  useEffect(() => {
    setDensity(filteredCommits.length > 25 ? '25' : 'all');
  }, [graph.repo.id]);

  // Reset custom dragged offsets when switching repository or density window
  useEffect(() => {
    setNodeOffsets({});
    setDraggingSha(null);
    dragRef.current = null;
  }, [graph.repo.id, density]);

  // If a focused commit or comparison highlight requires seeing older commits, switch to All automatically
  useEffect(() => {
    if (focusSha || highlightedShas.size > 0) {
      setDensity('all');
    }
  }, [focusSha, highlightedShas]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const branchColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of graph.branches) {
      map.set(b.name, b.color);
    }
    return map;
  }, [graph.branches]);

  // Map ONLY the latest live deployment per environment to its commit SHA so older commits don't repeat badges
  const liveEnvBySha = useMemo(() => {
    const map = new Map<string, { environment: string; url: string | null }>();
    for (const env of graph.environments) {
      if (!map.has(env.latestDeployment.commitSha)) {
        map.set(env.latestDeployment.commitSha, {
          environment: env.environment,
          url: env.latestDeployment.url,
        });
      }
    }
    return map;
  }, [graph.environments]);

  // Smart commit windowing so large repos stay crisp and readable
  const displayCommits = useMemo(() => {
    // filteredCommits is newest-first
    if (density === 'all') return filteredCommits;
    if (density === '25') return filteredCommits.slice(0, 25);
    if (density === '50') return filteredCommits.slice(0, 50);
    // Milestones only: branch HEADs, merges, divergences, live deployments, PR commits
    const milestones = filteredCommits.filter(
      (c) =>
        c.headBranches.length > 0 ||
        c.isMerge ||
        c.isDivergence ||
        liveEnvBySha.has(c.sha) ||
        c.pullRequests.length > 0
    );
    return milestones.length > 0 ? milestones : filteredCommits.slice(0, 25);
  }, [filteredCommits, density, liveEnvBySha]);

  const colsPerRow = useMemo(() => {
    const usable = Math.max(320, containerWidth - PAD_X * 2 - 24);
    return Math.max(3, Math.min(7, Math.floor(usable / STEP_X) + 1));
  }, [containerWidth]);

  const { orderedCommits, positions, metaBySha, canvasWidth, canvasHeight } = useMemo(() => {
    const ordered = [...displayCommits].sort(
      (a, b) => new Date(a.committedAt).getTime() - new Date(b.committedAt).getTime()
    );

    const bandCount = Math.max(1, Math.ceil(ordered.length / colsPerRow));

    // Compact lanes INDEPENDENTLY per row band so a repo with 17 branches doesn't create empty voids in every row!
    const bandLaneMaps: Array<Map<number, number>> = [];
    const maxLanePerBand: number[] = [];

    for (let b = 0; b < bandCount; b++) {
      const slice = ordered.slice(b * colsPerRow, (b + 1) * colsPerRow);
      const uniqueLanes = Array.from(new Set(slice.map((c) => c.lane))).sort((a, b2) => a - b2);
      const lMap = new Map<number, number>();
      // Cap visual sub-lanes per band at 3 so rows stay compact and clean
      uniqueLanes.forEach((l, idx) => lMap.set(l, Math.min(idx, 2)));
      bandLaneMaps.push(lMap);
      maxLanePerBand.push(Math.min(Math.max(0, uniqueLanes.length - 1), 2));
    }

    const bandTopY: number[] = [];
    let cursorY = PAD_Y;
    for (let b = 0; b < bandCount; b++) {
      bandTopY.push(cursorY);
      cursorY += maxLanePerBand[b] * STEP_Y + BAND_GAP;
    }

    const activeCols = Math.min(ordered.length || 1, colsPerRow);
    const width = PAD_X * 2 + Math.max(0, activeCols - 1) * STEP_X;
    const height = Math.max(320, cursorY - BAND_GAP + PAD_Y);

    const posMap = new Map<string, { x: number; y: number }>();
    const metaMap = new Map<
      string,
      { band: number; colInBand: number; visualCol: number; lane: number }
    >();

    ordered.forEach((c, idx) => {
      const band = Math.floor(idx / colsPerRow);
      const colInBand = idx % colsPerRow;
      const isReversed = band % 2 === 1;
      const visualCol = isReversed ? activeCols - 1 - colInBand : colInBand;
      const lane = bandLaneMaps[band]?.get(c.lane) ?? 0;

      posMap.set(c.sha, {
        x: PAD_X + visualCol * STEP_X,
        y: bandTopY[band] + lane * STEP_Y,
      });
      metaMap.set(c.sha, { band, colInBand, visualCol, lane });
    });

    return {
      orderedCommits: ordered,
      positions: posMap,
      metaBySha: metaMap,
      canvasWidth: width,
      canvasHeight: height,
    };
  }, [displayCommits, colsPerRow]);

  const hasHighlight = highlightedShas.size > 0;
  const activeFocusSha = draggingSha || hoveredSha || selectedSha;
  const hasMovedNodes = useMemo(
    () => Object.values(nodeOffsets).some((o) => o.dx !== 0 || o.dy !== 0),
    [nodeOffsets]
  );

  const effectivePositions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    for (const [sha, base] of positions.entries()) {
      const offset = nodeOffsets[sha];
      if (offset && (offset.dx !== 0 || offset.dy !== 0)) {
        map.set(sha, {
          x: Math.max(
            NODE_RADIUS + 24,
            Math.min(canvasWidth - NODE_RADIUS - 24, base.x + offset.dx)
          ),
          y: Math.max(
            NODE_RADIUS + 56,
            Math.min(canvasHeight - NODE_RADIUS - 56, base.y + offset.dy)
          ),
        });
      } else {
        map.set(sha, base);
      }
    }
    return map;
  }, [positions, nodeOffsets, canvasWidth, canvasHeight]);

  // Build clean, overlap-free directional arrows; fade long multi-band jumps unless focused
  const edgePaths = useMemo(() => {
    const paths: Array<{
      id: string;
      d: string;
      highlighted: boolean;
      dimmed: boolean;
      isMerge: boolean;
      isLongJump: boolean;
    }> = [];

    const sameRowArcTrack = new Map<string, number>();
    const turnTrack = new Map<string, number>();

    for (const edge of graph.edges) {
      const from = effectivePositions.get(edge.target);
      const to = effectivePositions.get(edge.source);
      const fromMeta = metaBySha.get(edge.target);
      const toMeta = metaBySha.get(edge.source);
      if (!from || !to || !fromMeta || !toMeta) continue;

      const bandDiff = Math.abs(toMeta.band - fromMeta.band);
      const isLongJump = bandDiff > 1;
      const touchesFocus =
        activeFocusSha !== null &&
        (edge.source === activeFocusSha || edge.target === activeFocusSha);

      // Hide non-focused multi-band jumps (>1 row away) to keep large graphs ultra-clean
      if (isLongJump && !touchesFocus && !hasHighlight) continue;

      const fromOffset = nodeOffsets[edge.target];
      const toOffset = nodeOffsets[edge.source];
      const isCustomRouted = Boolean(
        (fromOffset && (fromOffset.dx !== 0 || fromOffset.dy !== 0)) ||
          (toOffset && (toOffset.dx !== 0 || toOffset.dy !== 0))
      );

      let d: string;
      if (isCustomRouted) {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist;
        const uy = dy / dist;
        const startX = from.x + ux * (NODE_RADIUS + 6);
        const startY = from.y + uy * (NODE_RADIUS + 6);
        const endX = to.x - ux * ARROW_GAP;
        const endY = to.y - uy * ARROW_GAP;
        const bend = Math.min(44, dist * 0.18);
        const ctrl1X = startX + (endX - startX) * 0.35 - uy * bend * 0.16;
        const ctrl1Y = startY + (endY - startY) * 0.35 + ux * bend * 0.16;
        const ctrl2X = startX + (endX - startX) * 0.65 - uy * bend * 0.16;
        const ctrl2Y = startY + (endY - startY) * 0.65 + ux * bend * 0.16;
        d = `M ${startX} ${startY} C ${ctrl1X} ${ctrl1Y}, ${ctrl2X} ${ctrl2Y}, ${endX} ${endY}`;
      } else if (bandDiff === 0) {
        const goingRight = to.x >= from.x;
        const dir = goingRight ? 1 : -1;
        const dxCenter = Math.abs(to.x - from.x);
        const spanSteps = Math.max(1, Math.round(dxCenter / STEP_X));

        if (from.y === to.y) {
          if (spanSteps === 1) {
            const startX = from.x + dir * (NODE_RADIUS + 8);
            const endX = to.x - dir * ARROW_GAP;
            d = `M ${startX} ${from.y} L ${endX} ${to.y}`;
          } else {
            const key = `${fromMeta.band}:${fromMeta.lane}`;
            const trackIdx = sameRowArcTrack.get(key) ?? 0;
            sameRowArcTrack.set(key, trackIdx + 1);

            const startX = from.x + dir * (NODE_RADIUS * 0.55);
            const startY = from.y - NODE_RADIUS - 6;
            const endX = to.x - dir * (NODE_RADIUS * 0.72);
            const endY = to.y - NODE_RADIUS - 9;
            const midX = (startX + endX) / 2;
            const arcHeight = Math.min(118, 52 + trackIdx * 20 + Math.min(spanSteps * 8, 26));
            d = `M ${startX} ${startY} Q ${midX} ${from.y - arcHeight} ${endX} ${endY}`;
          }
        } else {
          const startX = from.x + dir * (NODE_RADIUS + 6);
          const endX = to.x - dir * ARROW_GAP;
          const dx = Math.max(44, Math.abs(endX - startX));
          const ctrl = Math.min(dx * 0.54, 84) * dir;
          d = `M ${startX} ${from.y} C ${startX + ctrl} ${from.y}, ${endX - ctrl} ${to.y}, ${endX} ${to.y}`;
        }
      } else {
        const wrapRight = fromMeta.band % 2 === 0;
        const turnKey = `${fromMeta.band}:${wrapRight ? 'R' : 'L'}`;
        const trackIdx = turnTrack.get(turnKey) ?? 0;
        turnTrack.set(turnKey, trackIdx + 1);

        const yStagger = Math.min(trackIdx * 7, 21);
        const outerMargin = 72 + Math.min(trackIdx, 3) * 22;

        if (wrapRight) {
          const startX = from.x + NODE_RADIUS + 7;
          const endX = to.x + ARROW_GAP;
          const turnX = Math.max(from.x, to.x) + outerMargin;
          d = `M ${startX} ${from.y + yStagger} C ${turnX} ${from.y + yStagger}, ${turnX} ${to.y - yStagger}, ${endX} ${to.y - yStagger}`;
        } else {
          const startX = from.x - NODE_RADIUS - 7;
          const endX = to.x - ARROW_GAP;
          const turnX = Math.min(from.x, to.x) - outerMargin;
          d = `M ${startX} ${from.y + yStagger} C ${turnX} ${from.y + yStagger}, ${turnX} ${to.y - yStagger}, ${endX} ${to.y - yStagger}`;
        }
      }

      const edgeHighlighted =
        (hasHighlight && highlightedShas.has(edge.source) && highlightedShas.has(edge.target)) ||
        touchesFocus;

      paths.push({
        id: edge.id,
        d,
        highlighted: edgeHighlighted,
        dimmed: (hasHighlight && !edgeHighlighted) || (activeFocusSha !== null && !touchesFocus && !hasHighlight),
        isMerge: edge.isMergeEdge,
        isLongJump,
      });
    }

    return paths;
  }, [
    graph.edges,
    effectivePositions,
    nodeOffsets,
    metaBySha,
    hasHighlight,
    highlightedShas,
    activeFocusSha,
  ]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [graph.repo.id, density]);

  useEffect(() => {
    if (!focusSha) return;
    const nodeEl = nodeRefs.current.get(focusSha);
    if (nodeEl) {
      nodeEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    }
  }, [focusSha, density]);

  const triggerSparkBurst = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 600);
  };

  if (orderedCommits.length === 0) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center animate-fade-in-up">
        <p className="font-serif-display text-xl">Nothing revealed by that spell.</p>
        <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
          Clear the search query or choose another branch in the bar above.
        </p>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        backgroundImage: 'radial-gradient(var(--border-hairline) 1.2px, transparent 1.2px)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* Floating Density / Clutter-Control Strip */}
      <div className="absolute left-5 top-3.5 z-20 flex items-center gap-2">
        <div
          className="flex items-center rounded-lg border p-0.5 text-[11px] shadow-md backdrop-blur-md"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {(
            [
              { id: '25', label: 'Latest 25' },
              { id: '50', label: 'Latest 50' },
              { id: 'milestones', label: 'Milestones' },
              { id: 'all', label: `All (${filteredCommits.length})` },
            ] as const
          ).map((opt) => {
            const active = density === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setDensity(opt.id)}
                className="relative rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer"
                style={{ color: active ? 'var(--accent)' : 'var(--text-secondary)' }}
              >
                {active && (
                  <motion.span
                    layoutId="mapDensityPill"
                    transition={WIZARD_SPRING}
                    className="absolute inset-0 rounded-md border"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                    }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1">
                  {opt.id === 'milestones' && <Sparkles className="h-3 w-3" />}
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Interactive Node Dragging Toggle & Reparo Reset */}
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => setDragEnabled((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium shadow-md backdrop-blur-md transition-colors cursor-pointer"
          style={{
            backgroundColor: dragEnabled ? 'var(--accent-soft)' : 'var(--bg-elevated)',
            borderColor: dragEnabled ? 'var(--accent)' : 'var(--border-hairline)',
            color: dragEnabled ? 'var(--accent)' : 'var(--text-secondary)',
          }}
          title={
            dragEnabled
              ? 'Wingardium Leviosa active — drag any commit node to rearrange (click to lock)'
              : 'Nodes locked — click to enable interactive dragging'
          }
        >
          {dragEnabled ? <Hand className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
          <span>{dragEnabled ? 'Drag Nodes' : 'Locked'}</span>
        </motion.button>

        {hasMovedNodes && (
          <motion.button
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setNodeOffsets({})}
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium shadow-md backdrop-blur-md transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
            title="Reparo — Restore all dragged commit nodes to their original layout"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reparo</span>
          </motion.button>
        )}
      </div>

      {/* Comparison highlight banner */}
      {highlightLabel && (
        <div
          className="animate-fade-in-up absolute left-1/2 top-4 z-20 -translate-x-1/2 flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium shadow-lg"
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

      {/* Quick vertical scroll jump controls */}
      <div className="absolute bottom-4 right-5 z-20 flex items-center gap-1.5">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium shadow-md cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
          title="Scroll to oldest commits (top)"
        >
          <ArrowUp className="h-3 w-3" />
          Oldest
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() =>
            scrollRef.current?.scrollTo({
              top: scrollRef.current.scrollHeight,
              behavior: 'smooth',
            })
          }
          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium shadow-md cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--accent)',
          }}
          title="Scroll to latest commits (bottom)"
        >
          Latest
          <ArrowDown className="h-3 w-3" />
        </motion.button>
      </div>

      {/* Pure Vertical-Scroll Serpentine Diagram Viewport */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto overflow-x-hidden pt-10">
        <div className="flex min-h-full w-full justify-center py-4">
          <div
            className="relative shrink-0"
            style={{ width: canvasWidth, height: canvasHeight }}
          >
            {/* Golden Lumos Spark Bursts */}
            <LumosSparkOverlay bursts={bursts} />

            {/* SVG Bent & U-Turn Arrows Layer (Marauder's Map Ink-Unfurl) */}
            <svg
              width={canvasWidth}
              height={canvasHeight}
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="git-arrow-default"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path
                    d="M 1 1.5 L 8.5 5 L 1 8.5"
                    fill="none"
                    stroke="var(--border-strong)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </marker>
                <marker
                  id="git-arrow-highlight"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path
                    d="M 1 1.5 L 8.5 5 L 1 8.5"
                    fill="none"
                    stroke="#E5C07B"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </marker>
              </defs>

              {edgePaths.map((edge, idx) => (
                <motion.path
                  key={`${graph.repo.id}-${density}-${edge.id}`}
                  d={edge.d}
                  fill="none"
                  stroke={edge.highlighted ? '#E5C07B' : 'var(--border-strong)'}
                  strokeWidth={edge.highlighted ? 3.2 : 2.5}
                  strokeLinecap="round"
                  strokeDasharray={
                    (edge.isMerge || edge.isLongJump) && !edge.highlighted ? '6 4' : undefined
                  }
                  markerEnd={
                    edge.highlighted
                      ? 'url(#git-arrow-highlight)'
                      : 'url(#git-arrow-default)'
                  }
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: edge.dimmed ? 0.16 : 0.95 }}
                  transition={{
                    pathLength: {
                      duration: 0.45,
                      delay: Math.min(idx * 0.016, 0.4),
                      ease: [0.22, 1, 0.36, 1],
                    },
                    opacity: { duration: 0.2 },
                  }}
                />
              ))}
            </svg>

            {/* Interactive Circular Commit Nodes + Arrow Callout Boxes */}
            {orderedCommits.map((commit) => {
              const pos = effectivePositions.get(commit.sha);
              const meta = metaBySha.get(commit.sha);
              if (!pos || !meta) return null;

              const branchColor = branchColorMap.get(commit.primaryBranch) || '#64C5EB';
              const isSelected = selectedSha === commit.sha;
              const isDragging = draggingSha === commit.sha;
              const isHighlighted = highlightedShas.has(commit.sha);
              const isDimmed = hasHighlight && !isHighlighted;
              const hasHead = commit.headBranches.length > 0;
              const liveEnv = liveEnvBySha.get(commit.sha);

              const topCallout =
                hasHead && meta.lane === 0
                  ? {
                      label: `${commit.headBranches[0]} tip`,
                      extra:
                        commit.headBranches.length > 1
                          ? `+${commit.headBranches.length - 1}`
                          : null,
                      color: branchColorMap.get(commit.headBranches[0]) || branchColor,
                    }
                  : commit.isMerge && !hasHead
                    ? {
                        label: 'Merge commit',
                        extra: null,
                        color: branchColor,
                      }
                    : null;

              const bottomCallout =
                hasHead && meta.lane > 0
                  ? {
                      type: 'branch' as const,
                      label: `${commit.headBranches[0]} tip`,
                      extra:
                        commit.headBranches.length > 1
                          ? `+${commit.headBranches.length - 1}`
                          : null,
                      color: branchColorMap.get(commit.headBranches[0]) || branchColor,
                    }
                  : liveEnv
                    ? {
                        type: 'deployment' as const,
                        label: liveEnv.environment,
                        url: liveEnv.url,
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
                  key={commit.sha}
                  ref={(el) => {
                    if (el) nodeRefs.current.set(commit.sha, el);
                    else nodeRefs.current.delete(commit.sha);
                  }}
                  onMouseEnter={() => {
                    if (!draggingSha) setHoveredSha(commit.sha);
                  }}
                  onMouseLeave={() => setHoveredSha((curr) => (curr === commit.sha ? null : curr))}
                  onPointerDown={(e) => {
                    if (!dragEnabled || e.button !== 0) return;
                    if ((e.target as HTMLElement).closest('a')) return;
                    const currOffset = nodeOffsets[commit.sha] ?? { dx: 0, dy: 0 };
                    dragRef.current = {
                      sha: commit.sha,
                      pointerId: e.pointerId,
                      startX: e.clientX,
                      startY: e.clientY,
                      origDx: currOffset.dx,
                      origDy: currOffset.dy,
                      moved: false,
                    };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    const active = dragRef.current;
                    if (!active || active.sha !== commit.sha || active.pointerId !== e.pointerId) {
                      return;
                    }
                    const deltaX = e.clientX - active.startX;
                    const deltaY = e.clientY - active.startY;
                    if (!active.moved && Math.hypot(deltaX, deltaY) > 4) {
                      active.moved = true;
                      setDraggingSha(commit.sha);
                    }
                    if (active.moved) {
                      setNodeOffsets((prev) => ({
                        ...prev,
                        [commit.sha]: {
                          dx: active.origDx + deltaX,
                          dy: active.origDy + deltaY,
                        },
                      }));
                    }
                  }}
                  onPointerUp={(e) => {
                    const active = dragRef.current;
                    if (!active || active.sha !== commit.sha || active.pointerId !== e.pointerId) {
                      return;
                    }
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                    if (active.moved) {
                      suppressClickRef.current = commit.sha;
                      setTimeout(() => {
                        if (suppressClickRef.current === commit.sha) {
                          suppressClickRef.current = null;
                        }
                      }, 50);
                    }
                    dragRef.current = null;
                    setDraggingSha(null);
                  }}
                  onPointerCancel={(e) => {
                    const active = dragRef.current;
                    if (!active || active.sha !== commit.sha) return;
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                    dragRef.current = null;
                    setDraggingSha(null);
                  }}
                  onClick={() => {
                    if (suppressClickRef.current === commit.sha) {
                      suppressClickRef.current = null;
                      return;
                    }
                    triggerSparkBurst(pos.x, pos.y);
                    onSelectCommit(commit);
                  }}
                  className={`group absolute flex items-center justify-center select-none ${
                    dragEnabled
                      ? isDragging
                        ? 'cursor-grabbing z-50'
                        : 'cursor-grab z-10'
                      : 'cursor-pointer z-10'
                  }`}
                  style={{
                    left: pos.x - NODE_RADIUS,
                    top: pos.y - NODE_RADIUS,
                    width: NODE_RADIUS * 2,
                    height: NODE_RADIUS * 2,
                    opacity: isDimmed ? 0.22 : 1,
                    touchAction: dragEnabled ? 'none' : undefined,
                  }}
                >
                  {/* Top Callout Box with Downward Arrow */}
                  {topCallout && (
                    <div className="pointer-events-none absolute bottom-[44px] left-1/2 -translate-x-1/2 flex flex-col items-center">
                      <div
                        className="whitespace-nowrap rounded-md border-2 px-2.5 py-1 text-[11px] font-semibold shadow-md"
                        style={{
                          backgroundColor: topCallout.color,
                          borderColor: '#081119',
                          color: '#081119',
                        }}
                      >
                        {topCallout.label}
                        {topCallout.extra && (
                          <span className="ml-1 opacity-75">{topCallout.extra}</span>
                        )}
                      </div>
                      <ArrowDown
                        className="h-4 w-4 -mt-0.5"
                        style={{ color: 'var(--text-secondary)' }}
                      />
                    </div>
                  )}

                  {/* Circular Commit Node + Pensieve Ripple + CI Status Rim Badge */}
                  <motion.div
                    initial={{ scale: 0.72, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.92 }}
                    transition={WIZARD_SPRING}
                    className="relative flex h-[38px] w-[38px] items-center justify-center rounded-full border-[3px]"
                    style={{
                      backgroundColor: branchColor,
                      borderColor:
                        isDragging || isSelected || isHighlighted ? '#E5C07B' : '#081119',
                      boxShadow: isDragging
                        ? '0 0 0 5px rgba(229, 192, 123, 0.45), 0 10px 24px rgba(0,0,0,0.5)'
                        : isSelected
                          ? '0 0 0 4px rgba(229, 192, 123, 0.36), 0 6px 16px rgba(0,0,0,0.4)'
                          : liveEnv
                            ? '0 0 0 3px rgba(61, 214, 181, 0.32), 0 4px 10px rgba(0,0,0,0.28)'
                            : '0 3px 10px rgba(0,0,0,0.28)',
                    }}
                  >
                    {isSelected && (
                      <span
                        className="animate-pensieve-ripple pointer-events-none absolute inset-[-4px] rounded-full border-2"
                        style={{ borderColor: '#E5C07B' }}
                      />
                    )}
                    {commit.isMerge && (
                      <span
                        className="h-3.5 w-3.5 rounded-full border-2"
                        style={{
                          borderColor: '#081119',
                          backgroundColor: 'rgba(255,255,255,0.45)',
                        }}
                      />
                    )}
                    {commit.ciStatus && (
                      <span
                        title={commit.ciSummary || `CI: ${commit.ciStatus}`}
                        className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-[1.5px] shadow"
                        style={{
                          borderColor: '#081119',
                          backgroundColor:
                            commit.ciStatus === 'success'
                              ? '#3DD6B5'
                              : commit.ciStatus === 'failure'
                                ? '#F07178'
                                : '#E5C07B',
                          color: '#081119',
                        }}
                      >
                        {commit.ciStatus === 'success' ? (
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        ) : commit.ciStatus === 'failure' ? (
                          <X className="h-2.5 w-2.5 stroke-[3]" />
                        ) : (
                          <Clock className="h-2.5 w-2.5 stroke-[2.5]" />
                        )}
                      </span>
                    )}
                  </motion.div>

                  {/* Bottom Callout Box with Upward Arrow */}
                  {bottomCallout && (
                    <div className="absolute top-[44px] left-1/2 -translate-x-1/2 flex flex-col items-center">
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

                  {/* Hover Tooltip */}
                  <div
                    className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-[82px] left-1/2 -translate-x-1/2 z-40 w-56 rounded-lg border px-3 py-2 shadow-xl"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-strong)',
                      display: topCallout || isDragging ? 'none' : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span style={{ color: 'var(--accent)' }}>{commit.shortSha}</span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        {relativeTime(commit.committedAt)}
                      </span>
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
                    {commit.pullRequests.length > 0 && (
                      <div
                        className="mt-1 flex items-center gap-1 font-mono text-[10px]"
                        style={{ color: '#B392F0' }}
                      >
                        <GitPullRequest className="h-2.5 w-2.5" />
                        <span>PR #{commit.pullRequests[0].number}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
