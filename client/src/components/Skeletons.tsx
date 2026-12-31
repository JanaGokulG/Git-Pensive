import React from 'react';
import { MarauderFootprints } from './MagicEffects';

export function SidebarRepoSkeleton() {
  return (
    <div className="space-y-1.5 px-2 py-1" aria-label="Loading repositories">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-lg border p-2.5 space-y-2"
          style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div className="skeleton-shimmer h-3 w-32 rounded" />
          <div className="skeleton-shimmer h-2.5 w-20 rounded" />
        </div>
      ))}
    </div>
  );
}

export function GraphCanvasSkeleton() {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden" aria-label="Loading commit graph">
      <div
        className="flex items-center justify-between gap-2 border-b px-5 py-2.5"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
      >
        <div className="flex items-center gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton-shimmer h-6 w-24 rounded-md" />
          ))}
        </div>
        <MarauderFootprints steps={4} className="opacity-70" />
      </div>
      <div className="flex-1 divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-4 px-6 py-4"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center gap-4 flex-1">
              <div className="skeleton-shimmer h-3.5 w-3.5 rounded-full shrink-0" />
              <div className="skeleton-shimmer h-4 w-20 rounded shrink-0" />
              <div className="skeleton-shimmer h-3.5 w-2/3 max-w-md rounded" />
            </div>
            <div className="flex items-center gap-4">
              <div className="skeleton-shimmer h-3 w-20 rounded hidden sm:block" />
              <div className="skeleton-shimmer h-3.5 w-14 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EnvironmentsTableSkeleton() {
  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4" aria-label="Loading environments">
      <div className="flex items-center justify-between">
        <div className="skeleton-shimmer h-6 w-44 rounded" />
        <div className="skeleton-shimmer h-8 w-36 rounded-lg" />
      </div>
      <div
        className="rounded-xl border overflow-hidden divide-y"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="skeleton-shimmer h-4 w-32 rounded" />
              <div className="skeleton-shimmer h-3 w-56 rounded" />
            </div>
            <div className="skeleton-shimmer h-6 w-24 rounded" />
            <div className="skeleton-shimmer h-8 w-28 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CompareSkeleton() {
  return (
    <div className="space-y-4 py-4" aria-label="Comparing branches">
      <div className="grid grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="rounded-lg border p-4 space-y-2"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <div className="skeleton-shimmer h-3 w-20 rounded" />
            <div className="skeleton-shimmer h-7 w-14 rounded" />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="rounded-lg border p-3.5 flex items-center gap-3"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <div className="skeleton-shimmer h-4 w-16 rounded" />
            <div className="skeleton-shimmer h-4 flex-1 rounded" />
            <div className="skeleton-shimmer h-3 w-20 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function GitHubRepoListSkeleton() {
  return (
    <div className="space-y-1.5 py-1" aria-label="Loading GitHub repositories">
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="rounded-lg border p-3 flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="space-y-1.5 flex-1">
            <div className="skeleton-shimmer h-3.5 w-40 rounded" />
            <div className="skeleton-shimmer h-2.5 w-64 rounded" />
          </div>
          <div className="skeleton-shimmer h-7 w-16 rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function InsightsSkeleton() {
  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6" aria-label="Loading insights">
      <div className="space-y-2">
        <div className="skeleton-shimmer h-6 w-48 rounded" />
        <div className="skeleton-shimmer h-3.5 w-80 rounded" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-xl border p-4 space-y-2"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <div className="skeleton-shimmer h-3 w-24 rounded" />
            <div className="skeleton-shimmer h-7 w-12 rounded" />
            <div className="skeleton-shimmer h-2.5 w-28 rounded" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[0, 1].map((col) => (
          <div
            key={col}
            className="rounded-xl border p-4 space-y-3"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <div className="skeleton-shimmer h-4 w-40 rounded" />
            {[0, 1, 2].map((row) => (
              <div key={row} className="skeleton-shimmer h-10 w-full rounded-lg" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
