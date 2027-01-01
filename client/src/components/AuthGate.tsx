import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, Download, GitBranch, Globe, Lock, Moon, Sun } from 'lucide-react';
import { PensiveLogo } from './Icons';
import { PatGuide } from './PatGuide';
import { AmbientMotes, WIZARD_SPRING } from './AmbientMotes';

interface AuthGateProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  onConnect: (token: string) => Promise<void>;
  onOpenTour: () => void;
  onCheckUpdates: () => void;
}

export function AuthGate({
  darkMode,
  onToggleTheme,
  onConnect,
  onOpenTour,
  onCheckUpdates,
}: AuthGateProps) {
  const [token, setToken] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) return;
    setSubmitting(true);
    try {
      await onConnect(token.trim());
      setToken('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="relative flex h-screen w-screen overflow-y-auto"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <AmbientMotes count={8} />
      {/* Top minimal bar */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-8 py-5">
        <div className="flex items-center gap-2.5">
          <PensiveLogo className="h-7 w-7" />
          <span className="font-serif-display text-lg tracking-tight">
            Git <span style={{ color: 'var(--accent)' }}>Pensive</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenTour}
            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--bg-elevated)',
            }}
            title="Take the Wizarding Tour"
          >
            <BookOpen className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            <span>Tour</span>
          </button>
          <button
            onClick={onCheckUpdates}
            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--bg-elevated)',
            }}
            title="Check for Updates"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Updates</span>
          </button>
          <button
            onClick={onToggleTheme}
            className="rounded-md border p-2 transition-colors cursor-pointer"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--bg-elevated)',
            }}
            title={darkMode ? 'Switch to light parchment' : 'Switch to dark ink'}
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main editorial 2-column layout */}
      <div className="m-auto grid w-full max-w-5xl grid-cols-1 lg:grid-cols-12 gap-10 px-8 py-20 items-center animate-fade-in-up">
        {/* Left column: Editorial statement */}
        <div className="lg:col-span-6 space-y-6">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium tracking-wide uppercase"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--accent)',
              backgroundColor: 'var(--accent-soft)',
            }}
          >
            Personal Git &amp; Deployment Atlas
          </div>

          <h1 className="font-serif-display text-4xl sm:text-5xl leading-[1.1] tracking-tight">
            Every branch, every live release, in one quiet view.
          </h1>

          <p className="text-sm leading-relaxed max-w-md" style={{ color: 'var(--text-secondary)' }}>
            Connect your GitHub account to map your own public and private repositories into a
            unified commit graph linked directly to live deployment URLs.
          </p>

          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Lock className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                Your Account Only
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Tracks strictly repositories owned by your GitHub account.
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <GitBranch className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                Unified Lineage
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Inspect divergence points, merges, and branch reachability.
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Globe className="h-3.5 w-3.5" style={{ color: 'var(--sage)' }} />
                Live Environments
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Auto-syncs GitHub Deployments plus custom environment URLs.
              </p>
            </div>
          </div>
        </div>

        {/* Right column: Connect card + PAT instructions */}
        <div className="lg:col-span-6">
          <div
            className="rounded-xl border p-6 sm:p-7 space-y-5 shadow-xl shadow-black/15"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="space-y-1">
              <h2 className="font-serif-display text-2xl">Connect your GitHub account</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Authenticate with a Personal Access Token to unlock your repositories.
              </p>
            </div>

            <PatGuide />

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="pat-input"
                  className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Personal Access Token
                </label>
                <input
                  id="pat-input"
                  type="password"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="w-full rounded-lg border px-3.5 py-2.5 font-mono text-xs focus:outline-none transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                transition={WIZARD_SPRING}
                type="submit"
                disabled={submitting || !token.trim()}
                className="lumos-btn flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-opacity disabled:opacity-50 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-ink)',
                }}
              >
                {submitting ? 'Verifying with GitHub...' : 'Connect Account & Enter Workspace'}
                {!submitting && <ArrowRight className="h-3.5 w-3.5" />}
              </motion.button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

