import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import type { UpdateCheckResult } from '@git-pensive/shared';
import { api } from '../api/client';
import { WIZARD_SPRING } from './AmbientMotes';

interface UpdateModalProps {
  open: boolean;
  onClose: () => void;
  onUpdateStatusChange?: (hasUpdate: boolean) => void;
  onToast?: (msg: string) => void;
}

export function UpdateModal({
  open,
  onClose,
  onUpdateStatusChange,
  onToast,
}: UpdateModalProps) {
  const [checking, setChecking] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [result, setResult] = useState<UpdateCheckResult | null>(null);
  const [downloadMessage, setDownloadMessage] = useState<string | null>(null);

  const runCheck = async () => {
    setChecking(true);
    setDownloadMessage(null);
    try {
      const res = await api.checkForUpdates();
      setResult(res);
      onUpdateStatusChange?.(res.status === 'update-available');
    } catch (err) {
      setResult({
        status: 'error',
        currentVersion: '1.0.0',
        errorMessage: err instanceof Error ? err.message : 'Failed to check for updates.',
      });
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (open) {
      void runCheck();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleDownload = async () => {
    if (!result) return;
    setDownloading(true);
    setDownloadMessage(null);
    try {
      const dl = await api.downloadUpdate({
        downloadUrl: result.downloadUrl,
        assetName: result.assetName,
        releaseUrl: result.releaseUrl,
      });
      setDownloadMessage(dl.message);
      onToast?.(dl.message);
    } catch (err) {
      setDownloadMessage(
        err instanceof Error ? err.message : 'Unable to start download. Try opening GitHub Releases.'
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={WIZARD_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-xl border shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between border-b px-5 py-4"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-lg border"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent)',
                    color: 'var(--accent)',
                  }}
                >
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-serif-display text-lg leading-tight">
                    Owl Post — Updates
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Check GitHub Releases for newer Git Pensive editions
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="rounded-md p-1.5 transition-colors cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Close update dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              {checking ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <RefreshCw
                    className="h-7 w-7 animate-spin mb-3"
                    style={{ color: 'var(--accent)' }}
                  />
                  <p className="text-sm font-medium">Dispatching an Owl to GitHub…</p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    Checking for the latest Git Pensive release scroll.
                  </p>
                </div>
              ) : result?.status === 'update-available' ? (
                <div className="space-y-4">
                  <div
                    className="flex items-center justify-between rounded-lg border px-3.5 py-2.5"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent)',
                    }}
                  >
                    <div>
                      <div
                        className="text-xs font-semibold"
                        style={{ color: 'var(--accent)' }}
                      >
                        New Edition Available
                      </div>
                      <div className="mt-0.5 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        v{result.currentVersion} →{' '}
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {result.latestVersion}
                        </strong>
                      </div>
                    </div>
                    <span
                      className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }}
                    >
                      {result.latestVersion}
                    </span>
                  </div>

                  {result.releaseNotes && (
                    <div
                      className="max-h-40 overflow-y-auto rounded-lg border p-3 text-xs leading-relaxed whitespace-pre-wrap"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {result.releaseNotes}
                    </div>
                  )}

                  {downloadMessage && (
                    <p
                      className="rounded-lg border px-3 py-2 text-xs"
                      style={{
                        backgroundColor: 'var(--sage-soft)',
                        borderColor: 'var(--sage)',
                        color: 'var(--sage)',
                      }}
                    >
                      {downloadMessage}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {result.releaseUrl && (
                      <a
                        href={result.releaseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Release Notes
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={handleDownload}
                      disabled={downloading}
                      className="lumos-btn ml-auto inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }}
                    >
                      {downloading ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>{downloading ? 'Downloading…' : 'Download & Update'}</span>
                    </motion.button>
                  </div>
                </div>
              ) : result?.status === 'error' ? (
                <div className="space-y-4 py-2">
                  <div
                    className="flex items-start gap-3 rounded-lg border p-3.5"
                    style={{
                      backgroundColor: 'var(--crimson-soft)',
                      borderColor: 'var(--crimson)',
                    }}
                  >
                    <AlertCircle
                      className="h-4 w-4 shrink-0 mt-0.5"
                      style={{ color: 'var(--crimson)' }}
                    />
                    <div className="text-xs">
                      <div className="font-semibold" style={{ color: 'var(--crimson)' }}>
                        The Owl Couldn&apos;t Reach GitHub
                      </div>
                      <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>
                        {result.errorMessage || 'Please check your internet connection and try again.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Installed: v{result.currentVersion}
                    </span>
                    <button
                      onClick={runCheck}
                      className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Try Again
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 py-2 text-center">
                  <div className="flex flex-col items-center">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-full border mb-3"
                      style={{
                        backgroundColor: 'var(--sage-soft)',
                        borderColor: 'var(--sage)',
                        color: 'var(--sage)',
                      }}
                    >
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h3 className="font-serif-display text-lg">
                      Your Spellbook is Up to Date
                    </h3>
                    <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      You are running Git Pensive{' '}
                      <span className="font-mono" style={{ color: 'var(--accent)' }}>
                        v{result?.currentVersion ?? '1.0.0'}
                      </span>
                      {result?.latestVersion ? ` (latest: ${result.latestVersion})` : ''}.
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      onClick={runCheck}
                      className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Check Again
                    </button>
                    {result?.releaseUrl && (
                      <a
                        href={result.releaseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--accent)',
                        }}
                      >
                        View Releases
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

