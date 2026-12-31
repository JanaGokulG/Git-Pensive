import React from 'react';
import {
  Columns2,
  GitBranch,
  Globe,
  ListTree,
  Network,
  RefreshCw,
  Rows2,
  Search,
} from 'lucide-react';
import type { BranchInfo, RepoSummary } from '@git-pensive/shared';
import type { LayoutOrientation } from '../utils/layoutDag';
import { FootstepsIcon, WandSparkIcon } from './Icons';

export type WorkspaceTab = 'graph' | 'environments' | 'compare';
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
  orientation,
  onToggleOrientation,
  syncing,
  onSync,
}: TopBarProps) {
  return (
    <header
      className="flex h-14 shrink-0 items-center justify-between gap-3 border-b px-5"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Left: Repo title + Tabs */}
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
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onChangeTab(tab.id)}
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                    color: active ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Filters + Rail/Map toggle + Sync */}
      {repo && (
        <div className="flex items-center gap-2">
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
                  className="w-56 rounded-lg border pl-8 pr-3 py-1.5 text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              {/* Rail vs Map view switcher */}
              <div
                className="flex items-center rounded-lg border p-0.5"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <button
                  onClick={() => onChangeGraphMode('rail')}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: graphMode === 'rail' ? 'var(--bg-elevated)' : 'transparent',
                    color: graphMode === 'rail' ? 'var(--accent)' : 'var(--text-muted)',
                  }}
                  title="Subway Rail Graph (fluid curved rails)"
                >
                  <ListTree className="h-3.5 w-3.5" />
                  Rail
                </button>
                <button
                  onClick={() => onChangeGraphMode('canvas')}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: graphMode === 'canvas' ? 'var(--bg-elevated)' : 'transparent',
                    color: graphMode === 'canvas' ? 'var(--accent)' : 'var(--text-muted)',
                  }}
                  title="Interactive Marauder’s Map Canvas (pan & zoom)"
                >
                  <Network className="h-3.5 w-3.5" />
                  Map
                </button>
              </div>

              {graphMode === 'canvas' && (
                <>
                  <select
                    value={selectedBranch}
                    onChange={(e) => onBranchChange(e.target.value)}
                    className="rounded-lg border px-2.5 py-1.5 text-xs font-medium focus:outline-none max-w-[140px]"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                    title="Filter by branch"
                  >
                    <option value="ALL">All branches ({branches.length})</option>
                    {branches.map((b) => (
                      <option key={b.name} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={onToggleOrientation}
                    className="rounded-lg border p-1.5 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                    title={
                      orientation === 'vertical'
                        ? 'Switch to Horizontal Tree layout'
                        : 'Switch to Vertical Timeline layout'
                    }
                  >
                    {orientation === 'vertical' ? (
                      <Columns2 className="h-3.5 w-3.5" />
                    ) : (
                      <Rows2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </>
              )}

              <button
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
                <span className="hidden lg:inline">Portkeys</span>
              </button>
            </>
          )}

          <button
            onClick={onSync}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-60 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent)',
              color: 'var(--accent)',
            }}
            title="Accio latest branches, commits, and GitHub deployments"
          >
            {syncing ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <WandSparkIcon className="h-3.5 w-3.5" />
            )}
            <span>{syncing ? 'Summoning...' : 'Accio Sync'}</span>
          </button>
        </div>
      )}
    </header>
  );
}
