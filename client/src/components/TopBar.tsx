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
      className="flex h-14 shrink-0 items-center justify-between gap-4 border-b px-4"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Left: Repo title + Wand-Trail Tabs */}
      <div className="flex items-center gap-3.5 min-w-0">
        {repo ? (
          <div className="min-w-0 max-w-[140px] 2xl:max-w-[200px]">
            <h1 className="truncate font-serif-display text-base tracking-tight">{repo.name}</h1>
          </div>
        ) : (
          <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Workspace
          </span>
        )}

        {repo && (
          <div
            className="flex h-8 shrink-0 items-center rounded-lg border p-0.5"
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
                  className="relative inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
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

      {/* Right: Filters | Sync + Tour + Updates */}
      <div className="flex items-center gap-2 shrink-0">
        {repo && (
          <>
            {activeTab === 'graph' && (
              <>
                <div className="relative hidden lg:block">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Revelio — search..."
                    className="h-8 w-36 2xl:w-44 rounded-lg border pl-8 pr-2.5 text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                {/* Map (default) vs Rail view switcher */}
                <div
                  className="flex h-8 shrink-0 items-center rounded-lg border p-0.5"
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
                        className="relative inline-flex h-full items-center gap-1 rounded-md px-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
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
                    className="w-32 2xl:w-36 shrink-0"
                    align="right"
                  />
                )}

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={onToggleDeployedOnly}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
                  style={{
                    backgroundColor: deployedOnly ? 'var(--sage-soft)' : 'var(--bg-canvas)',
                    borderColor: deployedOnly ? 'var(--sage)' : 'var(--border-hairline)',
                    color: deployedOnly ? 'var(--sage)' : 'var(--text-secondary)',
                  }}
                  title="Show only commits with live Portkey deployments"
                >
                  <Globe className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden 2xl:inline">Portkeys</span>
                </motion.button>
              </>
            )}

            <span
              className="mx-0.5 h-5 w-px shrink-0"
              style={{ backgroundColor: 'var(--border-hairline)' }}
              aria-hidden="true"
            />

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={onSync}
              disabled={syncing}
              className="lumos-btn inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors disabled:opacity-60 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent)',
                color: 'var(--accent)',
              }}
              title="Accio latest branches, commits, CI checks, PRs, and deployments"
            >
              {syncing ? (
                <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin" />
              ) : (
                <WandSparkIcon className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{syncing ? 'Summoning…' : 'Accio Sync'}</span>
            </motion.button>
          </>
        )}

        {/* Utility Group: Tour & Check for Updates */}
        <div
          className="flex h-8 shrink-0 items-center rounded-lg border p-0.5"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={onOpenTour}
            className="inline-flex h-full items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap transition-colors hover:bg-[var(--bg-elevated)] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            title="Marauder's Guide — Replay the Wizarding Tour"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
            <span className="hidden xl:inline">Tour</span>
          </motion.button>

          <span
            className="mx-0.5 h-4 w-px shrink-0"
            style={{ backgroundColor: 'var(--border-hairline)' }}
            aria-hidden="true"
          />

          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={onCheckUpdates}
            className="relative inline-flex h-full items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap transition-colors hover:bg-[var(--bg-elevated)] cursor-pointer"
            style={{
              color: hasUpdateAvailable ? 'var(--accent)' : 'var(--text-secondary)',
            }}
            title="Owl Post — Check for the latest Git Pensive update"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden xl:inline">Updates</span>
            {hasUpdateAvailable && (
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: 'var(--accent)' }}
              />
            )}
          </motion.button>
        </div>
      </div>
    </header>
  );
}
