import React from 'react';
import { motion } from 'motion/react';
import { GitBranch, Globe, KeyRound, Lock, Moon, Plus, Sun, Trash2 } from 'lucide-react';
import type { AuthStatus, RepoSummary } from '@git-pensive/shared';
import { PensiveLogo } from './Icons';
import { SidebarRepoSkeleton } from './Skeletons';
import { WIZARD_SPRING } from './AmbientMotes';

interface SidebarProps {
  repos: RepoSummary[];
  loadingRepos: boolean;
  selectedRepoId: number | null;
  auth: AuthStatus | null;
  darkMode: boolean;
  onSelectRepo: (id: number) => void;
  onDeleteRepo: (id: number) => void;
  onOpenAddRepo: () => void;
  onOpenVault: () => void;
  onToggleTheme: () => void;
}

export function Sidebar({
  repos,
  loadingRepos,
  selectedRepoId,
  auth,
  darkMode,
  onSelectRepo,
  onDeleteRepo,
  onOpenAddRepo,
  onOpenVault,
  onToggleTheme,
}: SidebarProps) {
  return (
    <aside
      className="flex h-full w-64 shrink-0 flex-col border-r"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Brand header */}
      <div
        className="flex h-14 items-center justify-between border-b px-4"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div className="flex items-center gap-2.5">
          <PensiveLogo className="h-6 w-6" />
          <span className="font-serif-display text-lg tracking-tight">
            Git <span style={{ color: 'var(--accent)' }}>Pensive</span>
          </span>
        </div>
        <button
          onClick={onToggleTheme}
          className="rounded-md p-1.5 transition-colors cursor-pointer"
          style={{ color: 'var(--text-muted)' }}
          title={darkMode ? 'Lumos — Switch to Light Parchment' : 'Nox — Switch to Dark Ink'}
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      {/* Track Repository button */}
      <div className="p-3">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onOpenAddRepo}
          className="lumos-btn flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-opacity hover:opacity-95 cursor-pointer"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-ink)',
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Track Repository
        </motion.button>
      </div>

      {/* Tracked repositories list */}
      <div className="flex-1 overflow-y-auto px-2 pb-3">
        <div
          className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-widest"
          style={{ color: 'var(--text-muted)' }}
        >
          Tracked ({repos.length})
        </div>

        {loadingRepos ? (
          <SidebarRepoSkeleton />
        ) : repos.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            No repositories tracked yet.
          </div>
        ) : (
          <div className="space-y-1">
            {repos.map((repo) => {
              const active = repo.id === selectedRepoId;
              return (
                <div
                  key={repo.id}
                  onClick={() => onSelectRepo(repo.id)}
                  className="relative group flex items-center justify-between gap-2 rounded-lg px-3 py-2 transition-colors cursor-pointer"
                  style={{
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="wandTrailActiveRepo"
                      transition={WIZARD_SPRING}
                      className="absolute inset-0 rounded-lg border"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-strong)',
                      }}
                    />
                  )}
                  <div className="relative z-10 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {repo.isPrivate ? (
                        <Lock className="h-3 w-3 shrink-0" style={{ color: 'var(--accent)' }} />
                      ) : (
                        <Globe className="h-3 w-3 shrink-0" style={{ color: 'var(--text-muted)' }} />
                      )}
                      <span className="truncate text-xs font-semibold">{repo.name}</span>
                    </div>
                    <div
                      className="mt-0.5 flex items-center gap-2 font-mono text-[10px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <span className="truncate">{repo.defaultBranch}</span>
                      {repo.branchCount !== undefined && (
                        <span className="inline-flex items-center gap-0.5 shrink-0">
                          <GitBranch className="h-2.5 w-2.5" />
                          {repo.branchCount}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteRepo(repo.id);
                    }}
                    className="relative z-10 opacity-0 group-hover:opacity-100 rounded p-1 transition-all cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                    title="Untrack repository"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer: Connected GitHub Account */}
      <div className="border-t p-3" style={{ borderColor: 'var(--border-hairline)' }}>
        <button
          onClick={onOpenVault}
          className="flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {auth?.avatarUrl ? (
              <img src={auth.avatarUrl} alt={auth.username} className="h-6 w-6 rounded-full" />
            ) : (
              <div
                className="flex h-6 w-6 items-center justify-center rounded-full"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                <KeyRound className="h-3.5 w-3.5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold">
                {auth?.username ? `@${auth.username}` : 'Token Vault'}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                Account &amp; Token Vault
              </div>
            </div>
          </div>
        </button>
      </div>
    </aside>
  );
}
