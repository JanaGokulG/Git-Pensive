import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, GitCompareArrows } from 'lucide-react';
import type { ComparisonResult, GraphPayload } from '@git-pensive/shared';
import { api } from '../api/client';
import { FootstepsIcon } from './Icons';
import { CompareSkeleton } from './Skeletons';

interface CompareViewProps {
  graph: GraphPayload;
  onHighlightComparison: (result: ComparisonResult) => void;
  onError: (err: unknown) => void;
}

interface TargetOption {
  value: string;
  type: 'branch' | 'environment';
  name: string;
  label: string;
}

export function CompareView({ graph, onHighlightComparison, onError }: CompareViewProps) {
  const options: TargetOption[] = [
    ...graph.branches.map((b) => ({
      value: `branch:${b.name}`,
      type: 'branch' as const,
      name: b.name,
      label: `Branch: ${b.name}`,
    })),
    ...graph.environments.map((e) => ({
      value: `environment:${e.environment}`,
      type: 'environment' as const,
      name: e.environment,
      label: `Env: ${e.environment} (${e.latestDeployment.commitSha.slice(0, 7)})`,
    })),
  ];

  const [baseVal, setBaseVal] = useState(options[0]?.value ?? '');
  const [headVal, setHeadVal] = useState(options[1]?.value ?? options[0]?.value ?? '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ComparisonResult | null>(null);

  useEffect(() => {
    if (!baseVal || !headVal) return;
    const baseOpt = options.find((o) => o.value === baseVal);
    const headOpt = options.find((o) => o.value === headVal);
    if (!baseOpt || !headOpt) return;

    let cancelled = false;
    setLoading(true);
    api
      .compare(graph.repo.id, {
        baseType: baseOpt.type,
        baseName: baseOpt.name,
        headType: headOpt.type,
        headName: headOpt.name,
      })
      .then((res) => {
        if (!cancelled) setResult(res);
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
  }, [baseVal, headVal, graph.repo.id]);

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-5xl space-y-5 animate-fade-in-up">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <FootstepsIcon className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              <h2 className="font-serif-display text-2xl">Marauder’s Diff</h2>
            </div>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Compare any two branches or live environments to reveal where timelines parted ways.
            </p>
          </div>
          {result && (result.aheadCount > 0 || result.behindCount > 0) && (
            <button
              onClick={() => onHighlightComparison(result)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent)',
                color: 'var(--accent)',
              }}
            >
              <Eye className="h-3.5 w-3.5" />
              Highlight Divergence on Graph
            </button>
          )}
        </div>

        <div
          className="flex flex-wrap items-center gap-3 rounded-xl border p-4"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex-1 min-w-[200px]">
            <label
              className="block text-[10px] font-semibold uppercase tracking-widest mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Base (Target)
            </label>
            <select
              value={baseVal}
              onChange={(e) => setBaseVal(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-xs font-medium focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-5" style={{ color: 'var(--text-muted)' }}>
            <GitCompareArrows className="h-4 w-4" />
          </div>

          <div className="flex-1 min-w-[200px]">
            <label
              className="block text-[10px] font-semibold uppercase tracking-widest mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Compare (Head)
            </label>
            <select
              value={headVal}
              onChange={(e) => setHeadVal(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-xs font-medium focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading && <CompareSkeleton />}

        {!loading && result && (
          <div className="space-y-5 animate-fade-in-up">
            {result.aheadCount === 0 && result.behindCount === 0 ? (
              <div
                className="rounded-xl border p-8 text-center space-y-2"
                style={{
                  backgroundColor: 'var(--sage-soft)',
                  borderColor: 'var(--sage)',
                }}
              >
                <CheckCircle2 className="mx-auto h-6 w-6" style={{ color: 'var(--sage)' }} />
                <h3 className="font-serif-display text-lg" style={{ color: 'var(--sage)' }}>
                  Mischief managed — these branches are completely aligned.
                </h3>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Both <span className="font-mono">{result.base.name}</span> and{' '}
                  <span className="font-mono">{result.head.name}</span> point to{' '}
                  <span className="font-mono">{result.base.sha.slice(0, 7)}</span>.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div
                    className="rounded-xl border p-4"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-hairline)' }}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                      Ahead of {result.base.name}
                    </span>
                    <div className="mt-1 font-mono text-2xl font-bold" style={{ color: 'var(--sage)' }}>
                      +{result.aheadCount}
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Only in {result.head.name}
                    </p>
                  </div>
                  <div
                    className="rounded-xl border p-4"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-hairline)' }}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                      Behind {result.base.name}
                    </span>
                    <div className="mt-1 font-mono text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                      -{result.behindCount}
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Missing from {result.head.name}
                    </p>
                  </div>
                  <div
                    className="rounded-xl border p-4"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-hairline)' }}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                      Merge Base
                    </span>
                    <div className="mt-1 font-mono text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {result.mergeBaseSha ? result.mergeBaseSha.slice(0, 7) : 'None'}
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Last shared ancestor
                    </p>
                  </div>
                </div>

                {result.aheadCommits.length > 0 && (
                  <div className="space-y-2">
                    <h3
                      className="text-[11px] font-semibold uppercase tracking-widest flex items-center gap-1.5"
                      style={{ color: 'var(--sage)' }}
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                      Only in {result.head.name} ({result.aheadCommits.length})
                    </h3>
                    <div
                      className="rounded-xl border divide-y"
                      style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-hairline)' }}
                    >
                      {result.aheadCommits.map((c) => (
                        <div
                          key={c.sha}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                          style={{ borderColor: 'var(--border-hairline)' }}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono shrink-0" style={{ color: 'var(--accent)' }}>
                              {c.shortSha}
                            </span>
                            <span className="truncate font-medium">{c.summary}</span>
                          </div>
                          <span className="shrink-0 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {c.authorName}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {result.behindCommits.length > 0 && (
                  <div className="space-y-2">
                    <h3
                      className="text-[11px] font-semibold uppercase tracking-widest flex items-center gap-1.5"
                      style={{ color: 'var(--accent)' }}
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                      Only in {result.base.name} ({result.behindCommits.length})
                    </h3>
                    <div
                      className="rounded-xl border divide-y"
                      style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-hairline)' }}
                    >
                      {result.behindCommits.map((c) => (
                        <div
                          key={c.sha}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                          style={{ borderColor: 'var(--border-hairline)' }}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono shrink-0" style={{ color: 'var(--accent)' }}>
                              {c.shortSha}
                            </span>
                            <span className="truncate font-medium">{c.summary}</span>
                          </div>
                          <span className="shrink-0 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {c.authorName}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
