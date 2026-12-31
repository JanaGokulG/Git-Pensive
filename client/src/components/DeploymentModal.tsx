import React, { useState } from 'react';
import { Globe, X } from 'lucide-react';
import type { BranchInfo, CommitNodeData, DeploymentStatus } from '@git-pensive/shared';

interface DeploymentModalProps {
  open: boolean;
  branches: BranchInfo[];
  initialCommit?: CommitNodeData | null;
  onClose: () => void;
  onSubmit: (data: {
    environment: string;
    url: string;
    commitSha?: string;
    branchName?: string;
    status: DeploymentStatus;
    description?: string;
  }) => Promise<void>;
}

export function DeploymentModal({
  open,
  branches,
  initialCommit,
  onClose,
  onSubmit,
}: DeploymentModalProps) {
  const [environment, setEnvironment] = useState('Staging');
  const [url, setUrl] = useState('');
  const [targetMode, setTargetMode] = useState<'commit' | 'branch'>(
    initialCommit ? 'commit' : 'branch'
  );
  const [branchName, setBranchName] = useState(
    initialCommit?.primaryBranch || branches[0]?.name || ''
  );
  const [commitSha, setCommitSha] = useState(initialCommit?.sha || '');
  const [status, setStatus] = useState<DeploymentStatus>('success');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        environment,
        url,
        commitSha: targetMode === 'commit' ? commitSha : undefined,
        branchName: targetMode === 'branch' ? branchName : initialCommit?.primaryBranch,
        status,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
      <div
        className="animate-modal-pop w-full max-w-md rounded-xl border p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4" style={{ color: 'var(--sage)' }} />
            <h2 className="font-serif-display text-xl">Link Custom Environment</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              className="block text-[11px] font-semibold uppercase tracking-wider mb-1"
              style={{ color: 'var(--text-secondary)' }}
            >
              Environment Name
            </label>
            <input
              type="text"
              required
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              placeholder="e.g., Production, Staging, QA Preview"
              className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label
              className="block text-[11px] font-semibold uppercase tracking-wider mb-1"
              style={{ color: 'var(--text-secondary)' }}
            >
              Live URL
            </label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://staging.example.com"
              className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTargetMode('branch')}
              className="flex-1 rounded-lg py-1.5 text-xs font-medium border cursor-pointer"
              style={{
                borderColor: targetMode === 'branch' ? 'var(--accent)' : 'var(--border-hairline)',
                backgroundColor: targetMode === 'branch' ? 'var(--accent-soft)' : 'transparent',
                color: targetMode === 'branch' ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              Attach to Branch HEAD
            </button>
            <button
              type="button"
              onClick={() => setTargetMode('commit')}
              className="flex-1 rounded-lg py-1.5 text-xs font-medium border cursor-pointer"
              style={{
                borderColor: targetMode === 'commit' ? 'var(--accent)' : 'var(--border-hairline)',
                backgroundColor: targetMode === 'commit' ? 'var(--accent-soft)' : 'transparent',
                color: targetMode === 'commit' ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              Pin to Commit SHA
            </button>
          </div>

          {targetMode === 'branch' ? (
            <div>
              <label
                className="block text-[11px] font-semibold uppercase tracking-wider mb-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Branch
              </label>
              <select
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                {branches.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name} ({b.headSha.slice(0, 7)})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label
                className="block text-[11px] font-semibold uppercase tracking-wider mb-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Commit SHA
              </label>
              <input
                type="text"
                required
                value={commitSha}
                onChange={(e) => setCommitSha(e.target.value)}
                placeholder="Full commit SHA"
                className="w-full rounded-lg border px-3 py-2 font-mono text-xs focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          )}

          <div>
            <label
              className="block text-[11px] font-semibold uppercase tracking-wider mb-1"
              style={{ color: 'var(--text-secondary)' }}
            >
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as DeploymentStatus)}
              className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="success">Live / Healthy</option>
              <option value="in_progress">Deploying</option>
              <option value="failure">Failed</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }}
            >
              {submitting ? 'Linking...' : 'Save Environment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
