import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Download,
  GitBranch,
  Globe,
  ListTree,
  Network,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import type { BranchInfo, RepoSummary } from '@git-pensive/shared';
import type { LayoutOrientation } from '../utils/layoutDag';
import { FootstepsIcon, WandSparkIcon } from './Icons';
import { SelectDropdown } from './SelectDropdown';
import { WIZARD_SPRING } from './AmbientMotes';

export type WorkspaceTab = 'graph' | 'environments' | 'compare' | 'insights';
export type GraphViewMode = 'rail' | 'canvas';

interface TopBarProps {
  repo: RepoSummary | null;
  branches: BranchInfo[];
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
  graphMode: GraphViewMode;
  onChangeGraphMode: (mode: GraphViewMode) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedBranch: string;
  onBranchChange: (b: string) => void;
  deployedOnly: boolean;
  onToggleDeployedOnly: () => void;
  orientation: LayoutOrientation;
  onToggleOrientation: () => void;
  syncing: boolean;
  onSync: () => void;
  onOpenTour: () => void;
  onCheckUpdates: () => void;
  hasUpdateAvailable?: boolean;
}

export function TopBar({
  repo,
  branches,
  activeTab,
  onChangeTab,
  graphMode,
  onChangeGraphMode,
  searchQuery,
  onSearchChange,
  selectedBranch,
  onBranchChange,
  deployedOnly,
  onToggleDeployedOnly,
  syncing,
  onSync,
  onOpenTour,
  onCheckUpdates,
  hasUpdateAvailable,
}: TopBarProps) {
  const branchOptions = useMemo(
    () => [
      { value: 'ALL', label: `All branches (${branches.length})` },
      ...branches.map((b) => ({
        value: b.name,
        label: b.name,
        dotColor: b.color,
        meta: b.headSha.slice(0, 7),
      })),
    ],
    [branches]
  );

  return (
    <header
      className="flex h-14 shrink-0 items-center justify-between gap-3 border-b px-5"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Left: Repo title + Wand-Trail Tabs */}
      <div className="flex items-center gap-5 min-w-0">
        {repo ? (
          <div className="min-w-0">
            <h1 className="truncate font-serif-display text-lg tracking-tight">{repo.name}</h1>
          </div>
        ) : (
          <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Workspace
          </span>
        )}

        {repo && (
          <div
            className="flex items-center rounded-lg border p-0.5"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {(
              [
                { id: 'graph', label: 'Graph', icon: <GitBranch className="h-3.5 w-3.5" /> },
                { id: 'environments', label: 'Environments', icon: <Globe className="h-3.5 w-3.5" /> },
                { id: 'compare', label: 'Compare', icon: <FootstepsIcon className="h-3.5 w-3.5" /> },
                { id: 'insights', label: 'Insights', icon: <Sparkles className="h-3.5 w-3.5" /> },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onChangeTab(tab.id)}
                  className="relative inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    color: active ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="wandTrailActiveTab"
                      transition={WIZARD_SPRING}
                      className="absolute inset-0 rounded-md border"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-strong)',
                      }}
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {tab.icon}
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Filters + Map/Rail toggle + Sync + Tour + Updates */}
      <div className="flex items-center gap-2">
        {repo && (
          <>
            {activeTab === 'graph' && (
              <>
                <div className="relative hidden md:block">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Revelio — search SHA, message, author..."
                    className="w-48 rounded-lg border pl-8 pr-3 py-1.5 text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                {/* Map (default) vs Rail view switcher with wand-trail glide */}
                <div
                  className="flex items-center rounded-lg border p-0.5"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  {(
                    [
                      { id: 'canvas', label: 'Map', icon: <Network className="h-3.5 w-3.5" /> },
                      { id: 'rail', label: 'Rail', icon: <ListTree className="h-3.5 w-3.5" /> },
                    ] as const
                  ).map((mode) => {
                    const active = graphMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        onClick={() => onChangeGraphMode(mode.id)}
                        className="relative inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer"
                        style={{
                          color: active ? 'var(--accent)' : 'var(--text-muted)',
                        }}
                      >
                        {active && (
                          <motion.span
                            layoutId="wandTrailGraphMode"
                            transition={WIZARD_SPRING}
                            className="absolute inset-0 rounded-md"
                            style={{ backgroundColor: 'var(--bg-elevated)' }}
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1">
                          {mode.icon}
                          {mode.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {graphMode === 'canvas' && (
                  <SelectDropdown
                    value={selectedBranch}
                    options={branchOptions}
                    onChange={onBranchChange}
                    className="w-36"
                    align="right"
                  />
                )}

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={onToggleDeployedOnly}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: deployedOnly ? 'var(--sage-soft)' : 'var(--bg-canvas)',
                    borderColor: deployedOnly ? 'var(--sage)' : 'var(--border-hairline)',
                    color: deployedOnly ? 'var(--sage)' : 'var(--text-secondary)',
                  }}
                  title="Show only commits with live Portkey deployments"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">Portkeys</span>
                </motion.button>
              </>
            )}

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={onSync}
              disabled={syncing}
              className="lumos-btn inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-60 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent)',
                color: 'var(--accent)',
              }}
              title="Accio latest branches, commits, CI checks, PRs, and deployments"
            >
              {syncing ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <WandSparkIcon className="h-3.5 w-3.5" />
              )}
              <span>{syncing ? 'Summoning...' : 'Accio Sync'}</span>
            </motion.button>
          </>
        )}

        {/* Wizarding Tour Button */}
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={onOpenTour}
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
          title="Marauder's Guide — Replay the Wizarding Tour"
        >
          <BookOpen className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
          <span className="hidden 2xl:inline">Tour</span>
        </motion.button>

        {/* Check for Updates Button */}
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={onCheckUpdates}
          className="relative inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor: hasUpdateAvailable ? 'var(--accent-soft)' : 'var(--bg-canvas)',
            borderColor: hasUpdateAvailable ? 'var(--accent)' : 'var(--border-hairline)',
            color: hasUpdateAvailable ? 'var(--accent)' : 'var(--text-secondary)',
          }}
          title="Owl Post — Check for the latest Git Pensive update"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Updates</span>
          {hasUpdateAvailable && (
            <span
              className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border"
              style={{ backgroundColor: 'var(--accent)', borderColor: 'var(--bg-surface)' }}
            />
          )}
        </motion.button>
      </div>
    </header>
  );
}
