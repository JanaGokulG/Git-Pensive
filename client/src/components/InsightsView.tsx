import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Crosshair,
  GitBranch,
  GitCompareArrows,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { EnvironmentDriftItem, InsightsPayload } from '@git-pensive/shared';
import { api } from '../api/client';
import { InsightsSkeleton } from './Skeletons';
import { WIZARD_SPRING } from './AmbientMotes';

interface InsightsViewProps {
  repoId: number;
  onLocateCommit: (sha: string) => void;
  onInspectDrift: (drift: EnvironmentDriftItem) => void;
  onError: (err: unknown) => void;
}

type BranchFilter = 'all' | 'merged' | 'stale' | 'active';

export function InsightsView({
  repoId,
  onLocateCommit,
  onInspectDrift,
  onError,
}: InsightsViewProps) {
  const [insights, setInsights] = useState<InsightsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [branchFilter, setBranchFilter] = useState<BranchFilter>('all');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getInsights(repoId)
      .then((res) => {
        if (!cancelled) setInsights(res);
      })
      .catch((err) => {
        if (!cancelled) onError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [repoId]);

  if (loading) {
    return <InsightsSkeleton />;
  }

  if (!insights) return null;

  const { summary, driftPairs, branchHealth, unmergedWork } = insights;
  const filteredBranches = branchHealth.filter((b) =>
    branchFilter === 'all' ? true : b.status === branchFilter
  );

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: 'var(--accent)' }} />
            <h2 className="font-serif-display text-2xl">Observatory Insights</h2>
          </div>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Environment drift, stale &amp; merged branch hygiene, and unmerged work radar across
            your repository.
          </p>
        </motion.div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              label: 'Environment Drift',
              value: summary.driftedEnvironmentCount,
              sub:
                summary.driftedEnvironmentCount === 0
                  ? 'All Portkeys aligned'
                  : 'Pairs out of sync',
              color: summary.driftedEnvironmentCount > 0 ? 'var(--accent)' : 'var(--sage)',
            },
            {
              label: 'Merged Branches',
              value: summary.mergedBranches,
              sub: 'Safe to clean up',
              color: '#64C5EB',
            },
            {
              label: 'Stale Branches',
              value: summary.staleBranches,
              sub: '14+ days inactive',
              color: summary.staleBranches > 0 ? 'var(--crimson)' : 'var(--text-secondary)',
            },
            {
              label: 'Unmerged Commits',
              value: summary.unmergedCommitCount,
              sub: 'Not in default or live env',
              color: summary.unmergedCommitCount > 0 ? 'var(--accent)' : 'var(--sage)',
            },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...WIZARD_SPRING, delay: idx * 0.05 }}
              className="rounded-xl border p-4"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <span
                className="text-[10px] font-semibold uppercase tracking-widest"
                style={{ color: 'var(--text-muted)' }}
              >
                {stat.label}
              </span>
              <div
                className="mt-1 font-mono text-2xl font-bold"
                style={{ color: stat.color }}
              >
                {stat.value}
              </div>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {stat.sub}
              </p>
            </motion.div>
          ))}
        </div>

        {/* 1. Environment Drift Matrix */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: 'var(--text-muted)' }}
            >
              Environment Drift Matrix
            </h3>
          </div>

          {driftPairs.length === 0 ? (
            <div
              className="rounded-xl border border-dashed p-6 text-center text-xs"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
            >
              Link at least one deployment environment (or sync GitHub Deployments) to reveal
              environment drift.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {driftPairs.map((pair, idx) => (
                <motion.div
                  key={pair.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...WIZARD_SPRING, delay: idx * 0.04 }}
                  className="rounded-xl border p-4 flex flex-col justify-between gap-3"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: pair.missingHotfixWarning
                      ? 'var(--accent)'
                      : 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <span>{pair.baseLabel}</span>
                        <GitCompareArrows
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                        />
                        <span>{pair.headLabel}</span>
                      </div>
                      <div
                        className="font-mono text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {pair.baseSha.slice(0, 7)} ↔ {pair.headSha.slice(0, 7)}
                      </div>
                    </div>

                    {pair.status === 'aligned' ? (
                      <span
                        className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: 'var(--sage-soft)',
                          borderColor: 'var(--sage)',
                          color: 'var(--sage)',
                        }}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Aligned
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        {pair.aheadCount > 0 && (
                          <span
                            className="rounded px-1.5 py-0.5 font-semibold"
                            style={{ backgroundColor: 'var(--sage-soft)', color: 'var(--sage)' }}
                          >
                            +{pair.aheadCount} ahead
                          </span>
                        )}
                        {pair.behindCount > 0 && (
                          <span
                            className="rounded px-1.5 py-0.5 font-semibold"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent)',
                            }}
                          >
                            -{pair.behindCount} behind
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {pair.missingHotfixWarning && (
                    <div
                      className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px]"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                    >
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {pair.baseLabel} has {pair.behindCount} commit(s) not present in{' '}
                        {pair.headLabel} — check for unmerged hotfixes.
                      </span>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onInspectDrift(pair)}
                      className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                      style={{
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      Inspect in Marauder’s Diff
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        {/* 2. Branch Hygiene & Unmerged Work Radar (2 columns) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Stale & Merged Branch Radar */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                className="text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: 'var(--text-muted)' }}
              >
                Stale &amp; Merged Branch Radar
              </h3>

              <div
                className="flex items-center rounded-lg border p-0.5 text-[10px]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                {(['all', 'merged', 'stale', 'active'] as const).map((tab) => {
                  const active = branchFilter === tab;
                  return (
                    <button
                      key={tab}
                      onClick={() => setBranchFilter(tab)}
                      className="relative rounded-md px-2 py-1 font-medium capitalize cursor-pointer"
                      style={{
                        color: active ? 'var(--accent)' : 'var(--text-muted)',
                      }}
                    >
                      {active && (
                        <motion.span
                          layoutId="insightsBranchFilterPill"
                          transition={WIZARD_SPRING}
                          className="absolute inset-0 rounded-md"
                          style={{ backgroundColor: 'var(--bg-elevated)' }}
                        />
                      )}
                      <span className="relative z-10">{tab}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredBranches.length === 0 ? (
              <div
                className="rounded-xl border border-dashed p-6 text-center text-xs"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
              >
                {branchHealth.length === 0
                  ? 'Only the default branch exists in this repository.'
                  : 'No branches match this filter — Mischief managed.'}
              </div>
            ) : (
              <div
                className="rounded-xl border divide-y overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                {filteredBranches.map((br, idx) => (
                  <motion.div
                    key={br.name}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ ...WIZARD_SPRING, delay: idx * 0.03 }}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: br.color }}
                        />
                        <span className="truncate font-mono text-xs font-semibold">{br.name}</span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                          style={{
                            backgroundColor:
                              br.status === 'merged'
                                ? 'rgba(100, 197, 235, 0.14)'
                                : br.status === 'stale'
                                  ? 'var(--crimson-soft)'
                                  : 'var(--sage-soft)',
                            color:
                              br.status === 'merged'
                                ? '#64C5EB'
                                : br.status === 'stale'
                                  ? 'var(--crimson)'
                                  : 'var(--sage)',
                          }}
                        >
                          {br.status === 'merged' ? 'Merged · Safe to delete' : br.status}
                        </span>
                      </div>
                      <div
                        className="flex items-center gap-3 font-mono text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {br.daysSinceLastCommit}d ago
                        </span>
                        <span>+{br.aheadCount} ahead</span>
                        <span>-{br.behindCount} behind</span>
                      </div>
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onLocateCommit(br.headSha)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <Crosshair className="h-3 w-3" style={{ color: 'var(--accent)' }} />
                      Locate
                    </motion.button>
                  </motion.div>
                ))}
              </div>
            )}
          </section>

          {/* Unmerged Work Radar */}
          <section className="space-y-3">
            <h3
              className="text-[11px] font-semibold uppercase tracking-widest flex items-center gap-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              <Layers className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              Unmerged Work Radar
            </h3>

            {unmergedWork.length === 0 ? (
              <div
                className="rounded-xl border p-6 text-center space-y-1.5"
                style={{
                  backgroundColor: 'var(--sage-soft)',
                  borderColor: 'var(--sage)',
                }}
              >
                <CheckCircle2 className="mx-auto h-5 w-5" style={{ color: 'var(--sage)' }} />
                <p className="text-xs font-semibold" style={{ color: 'var(--sage)' }}>
                  Mischief managed — no stranded commits detected.
                </p>
                <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Every tracked commit has either reached the default branch or a live environment.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {unmergedWork.map((group, gIdx) => (
                  <motion.div
                    key={group.branchName}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...WIZARD_SPRING, delay: gIdx * 0.05 }}
                    className="rounded-xl border overflow-hidden"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div
                      className="flex items-center justify-between border-b px-4 py-2.5"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-center gap-2 font-mono text-xs font-semibold">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: group.branchColor }}
                        />
                        <GitBranch className="h-3.5 w-3.5 opacity-70" />
                        <span>{group.branchName}</span>
                      </div>
                      <span
                        className="font-mono text-[10px]"
                        style={{ color: 'var(--accent)' }}
                      >
                        {group.commits.length} unmerged
                      </span>
                    </div>

                    <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                      {group.commits.slice(0, 6).map((c) => (
                        <button
                          key={c.sha}
                          onClick={() => onLocateCommit(c.sha)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs transition-colors cursor-pointer"
                          style={{ borderColor: 'var(--border-hairline)' }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="font-mono text-[11px] shrink-0"
                              style={{ color: 'var(--accent)' }}
                            >
                              {c.shortSha}
                            </span>
                            <span className="truncate font-medium">{c.summary}</span>
                          </div>
                          <span
                            className="shrink-0 text-[10px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {c.authorName}
                          </span>
                        </button>
                      ))}
                      {group.commits.length > 6 && (
                        <div
                          className="px-4 py-2 text-[11px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          +{group.commits.length - 6} more commits in {group.branchName}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

