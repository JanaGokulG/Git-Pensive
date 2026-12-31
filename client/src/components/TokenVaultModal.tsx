import React, { useState } from 'react';
import { CheckCircle2, KeyRound, LogOut, X } from 'lucide-react';
import type { AuthStatus } from '@git-pensive/shared';
import { PatGuide } from './PatGuide';

interface TokenVaultModalProps {
  open: boolean;
  auth: AuthStatus | null;
  onClose: () => void;
  onSaveToken: (token: string) => Promise<void>;
  onRemoveToken: () => Promise<void>;
}

export function TokenVaultModal({
  open,
  auth,
  onClose,
  onSaveToken,
  onRemoveToken,
}: TokenVaultModalProps) {
  const [token, setToken] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) return;
    setSaving(true);
    try {
      await onSaveToken(token.trim());
      setToken('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
      <div
        className="animate-modal-pop w-full max-w-lg rounded-xl border p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4" style={{ color: 'var(--accent)' }} />
            <h2 className="font-serif-display text-xl">GitHub Account &amp; Token Vault</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 transition-colors cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {auth?.authenticated && (
          <div
            className="flex items-center justify-between rounded-lg border p-3.5"
            style={{
              backgroundColor: 'var(--sage-soft)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex items-center gap-3">
              {auth.avatarUrl && (
                <img src={auth.avatarUrl} alt={auth.username} className="h-9 w-9 rounded-full" />
              )}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--sage)' }}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Signed in as @{auth.username}
                </div>
                {auth.rateLimitRemaining !== undefined && (
                  <p className="text-[11px] font-mono mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    API Quota: {auth.rateLimitRemaining} / {auth.rateLimitLimit} remaining
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={async () => {
                await onRemoveToken();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--crimson)',
                backgroundColor: 'var(--bg-elevated)',
              }}
              title="Disconnect GitHub account"
            >
              <LogOut className="h-3.5 w-3.5" />
              Mischief Managed (Sign Out)
            </button>
          </div>
        )}

        <PatGuide />

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              {auth?.authenticated ? 'Replace Personal Access Token' : 'Personal Access Token'}
            </label>
            <input
              type="password"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              className="w-full rounded-lg border px-3 py-2 font-mono text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer"
              style={{
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving || !token.trim()}
              className="rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-ink)',
              }}
            >
              {saving ? 'Verifying...' : 'Update Token'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
