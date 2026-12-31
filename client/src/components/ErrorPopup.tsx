import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Ghost, KeyRound, RotateCcw, ShieldAlert, Sparkles, X } from 'lucide-react';
import type { ApiErrorPayload } from '@git-pensive/shared';
import { CurseBoltIcon } from './Icons';
import { WIZARD_SPRING } from './AmbientMotes';

interface ErrorPopupProps {
  error: ApiErrorPayload | null;
  onClose: () => void;
  onRetry?: () => void;
  onOpenSettings?: () => void;
}

const FLAVOR: Record<
  ApiErrorPayload['code'],
  {
    badge: string;
    headline: string;
    subline: string;
    accentColor: string;
    icon: React.ReactNode;
  }
> = {
  FATAL: {
    badge: 'UNFORGIVABLE EXCEPTION',
    headline: 'Avada Kedavra — the request didn’t survive.',
    subline: 'Something struck down the connection before the chronicle could return.',
    accentColor: '#5EA37A',
    icon: <CurseBoltIcon className="h-5 w-5" />,
  },
  RATE_LIMIT: {
    badge: 'QUOTA DRAINED',
    headline: 'The Dementors drained your GitHub API quota.',
    subline: 'A sudden chill hit the rate limit. Wait for the reset window or verify your token.',
    accentColor: '#6B9AC4',
    icon: <Ghost className="h-5 w-5" />,
  },
  AUTH_ERROR: {
    badge: 'VAULT SEALED',
    headline: 'The vault door stayed firmly sealed.',
    subline: 'GitHub refused access. Check your Personal Access Token or account ownership.',
    accentColor: '#C8A25A',
    icon: <KeyRound className="h-5 w-5" />,
  },
  NOT_FOUND: {
    badge: 'INVISIBILITY CLOAK',
    headline: 'Hidden under an Invisibility Cloak.',
    subline: 'We couldn’t locate that repository or resource under your account.',
    accentColor: '#A584C4',
    icon: <Sparkles className="h-5 w-5" />,
  },
  VALIDATION_ERROR: {
    badge: 'MISPRONOUNCED INCANTATION',
    headline: 'It’s Levi-o-sa, not Levio-sa.',
    subline: 'A small detail in the input wasn’t quite right. Review the diagnostic note below.',
    accentColor: '#C9645B',
    icon: <ShieldAlert className="h-5 w-5" />,
  },
};

export function ErrorPopup({ error, onClose, onRetry, onOpenSettings }: ErrorPopupProps) {
  const theme = error ? (FLAVOR[error.code] ?? FLAVOR.FATAL) : FLAVOR.FATAL;
  const showSettings = error ? error.code === 'AUTH_ERROR' || error.code === 'RATE_LIMIT' : false;

  return (
    <AnimatePresence>
      {error && (
        <motion.div
          key="error-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <motion.div
            key="error-card"
            initial={{ opacity: 0, scale: 0.92, y: 10, filter: 'blur(4px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.95, y: 6, filter: 'blur(3px)' }}
            transition={WIZARD_SPRING}
            className="relative w-full max-w-md rounded-xl border p-6 shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: theme.accentColor,
              color: 'var(--text-primary)',
            }}
          >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-md p-1.5 transition-colors cursor-pointer"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Close error popup"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3.5">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
            style={{
              borderColor: theme.accentColor,
              color: theme.accentColor,
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            {theme.icon}
          </div>
          <div className="space-y-1 pr-6">
            <span
              className="block text-[10px] font-semibold tracking-widest uppercase"
              style={{ color: theme.accentColor }}
            >
              {theme.badge}
            </span>
            <h2 className="font-serif-display text-xl leading-snug">{theme.headline}</h2>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {theme.subline}
            </p>
          </div>
        </div>

        <div
          className="mt-4 rounded-lg border p-3 font-mono text-xs space-y-1"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center justify-between text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>
            <span>Diagnostic</span>
            {error.statusCode > 0 && <span>HTTP {error.statusCode}</span>}
          </div>
          <p className="break-words" style={{ color: 'var(--text-primary)' }}>
            {error.message}
          </p>
          {error.details && (
            <p className="text-[11px] break-words" style={{ color: 'var(--text-secondary)' }}>
              {error.details}
            </p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          {showSettings && onOpenSettings && (
            <button
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer"
              style={{
                borderColor: 'var(--accent)',
                color: 'var(--accent)',
                backgroundColor: 'var(--accent-soft)',
              }}
            >
              <KeyRound className="h-3.5 w-3.5" />
              Token Vault
            </button>
          )}
          {onRetry && (
            <button
              onClick={() => {
                onClose();
                onRetry();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-ink)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Cast Reparo
            </button>
          )}
            <button
              onClick={onClose}
              className="rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer"
              style={{
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              Dismiss
            </button>
          </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
