import React from 'react';
import { PensiveLogo } from './Icons';

interface DesktopTitleBarProps {
  activeRepoName?: string | null;
}

export function DesktopTitleBar({ activeRepoName }: DesktopTitleBarProps) {
  const bridge = typeof window !== 'undefined' ? window.gitPensive : undefined;
  if (!bridge?.isDesktop) return null;

  const isMac = bridge.platform === 'darwin';

  return (
    <div
      className={`flex h-[34px] shrink-0 select-none items-center justify-between border-b text-xs ${
        isMac ? 'pl-20 pr-4' : 'pl-3.5 pr-36'
      }`}
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border-hairline)',
        color: 'var(--text-secondary)',
        // Allow native window dragging and double-click maximize
        ['WebkitAppRegion' as string]: 'drag',
      }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <PensiveLogo className="h-4 w-4 shrink-0" />
        <span
          className="font-semibold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          Git Pensive
        </span>
        {activeRepoName && (
          <>
            <span style={{ color: 'var(--border-strong)' }}>/</span>
            <span
              className="truncate font-mono text-[11px]"
              style={{ color: 'var(--text-muted)' }}
            >
              {activeRepoName}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
