import React, { useEffect, useState } from 'react';
import { Check, Globe, Lock, Plus, Search, X } from 'lucide-react';
import type { AuthStatus, GitHubRepoCandidate } from '@git-pensive/shared';
import { api } from '../api/client';
import { GitHubRepoListSkeleton } from './Skeletons';

interface AddRepoModalProps {
  open: boolean;
  auth: AuthStatus | null;
  trackedFullNames: Set<string>;
  onClose: () => void;
  onAddRepo: (identifier: string) => Promise<void>;
  onError: (err: unknown) => void;
}

export function AddRepoModal({
  open,
  auth,
  trackedFullNames,
  onClose,
  onAddRepo,
  onError,
}: AddRepoModalProps) {
  const [addingName, setAddingName] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [visibility, setVisibility] = useState<'all' | 'private' | 'public'>('all');
  const [candidates, setCandidates] = useState<GitHubRepoCandidate[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  useEffect(() => {
    if (!open || !auth?.authenticated) return;
    let cancelled = false;
    setLoadingList(true);
    api
      .listGitHubRepos()
      .then((list) => {
        if (!cancelled) setCandidates(list);
      })
      .catch((err) => {
        if (!cancelled) onError(err);
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, auth?.authenticated]);

  if (!open) return null;

  const handleTrack = async (fullName: string) => {
    setAddingName(fullName);
    try {
      await onAddRepo(fullName);
      onClose();
    } finally {
      setAddingName(null);
    }
  };

  const filteredCandidates = candidates.filter((c) => {
    if (visibility === 'private' && !c.isPrivate) return false;
    if (visibility === 'public' && c.isPrivate) return false;
    if (!filter.trim()) return true;
    const q = filter.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.description ?? '').toLowerCase().includes(q) ||
      (c.language ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
      <div
        className="animate-modal-pop w-full max-w-xl rounded-xl border p-6 shadow-2xl space-y-4"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-xl">Your GitHub Repositories</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Showing repositories owned by{' '}
              <span className="font-mono" style={{ color: 'var(--accent)' }}>
                @{auth?.username}
              </span>
              . Select one to map its branches and deployments.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search + Visibility filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter your repositories by name or language..."
              className="w-full rounded-lg border pl-8 pr-3 py-2 text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div
            className="flex items-center rounded-lg border p-0.5 text-[11px]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {(['all', 'private', 'public'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setVisibility(v)}
                className="rounded-md px-2.5 py-1 font-medium capitalize transition-colors cursor-pointer"
                style={{
                  backgroundColor: visibility === v ? 'var(--bg-elevated)' : 'transparent',
                  color: visibility === v ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto space-y-1.5 pr-1">
          {loadingList ? (
            <GitHubRepoListSkeleton />
          ) : filteredCandidates.length === 0 ? (
            <div className="py-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              No matching repositories found in your GitHub account.
            </div>
          ) : (
            filteredCandidates.map((repo) => {
              const alreadyTracked = trackedFullNames.has(repo.fullName);
              const isAdding = addingName === repo.fullName;
              return (
                <div
                  key={repo.id}
                  className="flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {repo.isPrivate ? (
                        <Lock className="h-3 w-3 shrink-0" style={{ color: 'var(--accent)' }} />
                      ) : (
                        <Globe className="h-3 w-3 shrink-0" style={{ color: 'var(--text-muted)' }} />
                      )}
                      <span className="truncate text-xs font-semibold">{repo.name}</span>
                      {repo.language && (
                        <span
                          className="rounded px-1.5 py-0.5 font-mono text-[10px]"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          {repo.language}
                        </span>
                      )}
                    </div>
                    {repo.description && (
                      <p
                        className="truncate text-[11px] mt-0.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {repo.description}
                      </p>
                    )}
                  </div>

                  {alreadyTracked ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium"
                      style={{ color: 'var(--sage)', backgroundColor: 'var(--sage-soft)' }}
                    >
                      <Check className="h-3 w-3" />
                      Tracked
                    </span>
                  ) : (
                    <button
                      disabled={addingName !== null}
                      onClick={() => handleTrack(repo.fullName)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md px-3 py-1.5 text-[11px] font-semibold transition-opacity disabled:opacity-50 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }}
                    >
                      {!isAdding && <Plus className="h-3 w-3" />}
                      {isAdding ? 'Syncing...' : 'Track'}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
