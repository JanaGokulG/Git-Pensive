import React from 'react';
import { ExternalLink } from 'lucide-react';

const GITHUB_PAT_URL =
  'https://github.com/settings/tokens/new?scopes=repo,read:user&description=Git%20Pensive';

export function PatGuide() {
  return (
    <div
      className="rounded-lg border p-3.5 space-y-2.5 text-xs"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--text-secondary)' }}
        >
          How to generate a GitHub PAT
        </span>
        <a
          href={GITHUB_PAT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          Open GitHub Token Page
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      <ol className="space-y-1.5 list-decimal list-inside" style={{ color: 'var(--text-secondary)' }}>
        <li>
          Go to <span style={{ color: 'var(--text-primary)' }}>GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)</span>, or use the quick link above.
        </li>
        <li>
          Click <span style={{ color: 'var(--text-primary)' }}>Generate new token (classic)</span> and give it a note like <code className="px-1 py-0.5 rounded bg-black/15 dark:bg-white/10 text-[11px]">Git Pensive</code>.
        </li>
        <li>
          Check the <code className="px-1 py-0.5 rounded bg-black/15 dark:bg-white/10 text-[11px]">repo</code> scope (for your public &amp; private branches, commits, and deployments) and <code className="px-1 py-0.5 rounded bg-black/15 dark:bg-white/10 text-[11px]">read:user</code>.
        </li>
        <li>
          Choose an expiration, click <span style={{ color: 'var(--text-primary)' }}>Generate token</span>, and copy the <code className="px-1 py-0.5 rounded bg-black/15 dark:bg-white/10 text-[11px]">ghp_...</code> value immediately.
        </li>
        <li>
          Paste it below. Your token is encrypted locally (AES-256-GCM) in PostgreSQL and never leaves your machine.
        </li>
      </ol>
    </div>
  );
}

