import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileText,
  GitCompareArrows,
} from 'lucide-react';
import type { CommitNodeData, ComparisonResult, GraphPayload } from '@git-pensive/shared';
import { api } from '../api/client';
import { FootstepsIcon } from './Icons';
import { CompareSkeleton } from './Skeletons';
import { SelectDropdown } from './SelectDropdown';
import { WIZARD_SPRING } from './AmbientMotes';

interface CompareViewProps {
  graph: GraphPayload;
  initialBase?: string;
  initialHead?: string;
  onHighlightComparison: (result: ComparisonResult) => void;
  onError: (err: unknown) => void;
}

function generateReleaseNotesMarkdown(repoName: string, result: ComparisonResult): string {
  const dateStr = new Date().toISOString().slice(0, 10);
  const features: CommitNodeData[] = [];
  const fixes: CommitNodeData[] = [];
  const chores: CommitNodeData[] = [];
  const other: CommitNodeData[] = [];

  for (const c of result.aheadCommits) {
    const lower = c.summary.toLowerCase();
    if (/^(feat|feature)(\(|:|\s)|^add\b|^implement\b/.test(lower)) {
      features.push(c);
    } else if (/^(fix|hotfix|bugfix|patch)(\(|:|\s)|^fix\b/.test(lower)) {
      fixes.push(c);
    } else if (/^(chore|refactor|perf|style|docs|ci|build|test)(\(|:|\s)/.test(lower)) {
      chores.push(c);
    } else {
      other.push(c);
    }
  }

  const formatLine = (c: CommitNodeData) => {
    const prs =
      c.pullRequests.length > 0
        ? ` (${c.pullRequests.map((p) => `[#${p.number}](${p.htmlUrl})`).join(', ')})`
        : '';
    return `- ${c.summary}${prs} — \`${c.shortSha}\` (@${c.authorName})`;
  };

  const sections: string[] = [
    `# Release Notes — ${repoName}`,
    `**Range:** \`${result.base.name}\` → \`${result.head.name}\` · **Date:** ${dateStr} · **Commits:** ${result.aheadCount}`,
    '',
  ];

  if (features.length > 0) {
    sections.push('## ✨ Features', ...features.map(formatLine), '');
  }
  if (fixes.length > 0) {
    sections.push('## 🛠 Bug Fixes & Hotfixes', ...fixes.map(formatLine), '');
  }
  if (chores.length > 0) {
    sections.push('## ⚙️ Improvements & Chores', ...chores.map(formatLine), '');
  }
  if (other.length > 0) {
    sections.push('## 📝 Other Changes', ...other.map(formatLine), '');
  }

  return sections.join('\n').trim() + '\n';
}

export function CompareView({
  graph,
  initialBase,
  initialHead,
  onHighlightComparison,
  onError,
}: CompareViewProps) {
  const options = useMemo(
    () => [
      ...graph.branches.map((b) => ({
        value: `branch:${b.name}`,
        type: 'branch' as const,
        name: b.name,
        label: `Branch: ${b.name}`,
        dotColor: b.color,
        meta: b.headSha.slice(0, 7),
      })),
      ...graph.environments.map((e) => ({
        value: `environment:${e.environment}`,
        type: 'environment' as const,
        name: e.environment,
        label: `Env: ${e.environment}`,
        dotColor: '#3DD6B5',
        meta: e.latestDeployment.commitSha.slice(0, 7),
      })),
    ],
    [graph.branches, graph.environments]
  );

  const [baseVal, setBaseVal] = useState(initialBase || options[0]?.value || '');
  const [headVal, setHeadVal] = useState(
    initialHead || options[1]?.value || options[0]?.value || ''
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [copiedNotes, setCopiedNotes] = useState(false);

  useEffect(() => {
    if (initialBase) setBaseVal(initialBase);
    if (initialHead) setHeadVal(initialHead);
  }, [initialBase, initialHead]);

  useEffect(() => {
    if (!baseVal || !headVal) return;
    const baseOpt = options.find((o) => o.value === baseVal);
    const headOpt = options.find((o) => o.value === headVal);
    if (!baseOpt || !headOpt) return;

    let cancelled = false;
    setLoading(true);
    setShowNotes(false);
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

  const releaseNotes = useMemo(() => {
    if (!result || result.aheadCount === 0) return '';
    return generateReleaseNotesMarkdown(graph.repo.fullName, result);
  }, [graph.repo.fullName, result]);

  const handleCopyNotes = async () => {
    if (!releaseNotes) return;
    try {
      await navigator.clipboard.writeText(releaseNotes);
      setCopiedNotes(true);
      setTimeout(() => setCopiedNotes(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadNotes = () => {
    if (!releaseNotes || !result) return;
    const blob = new Blob([releaseNotes], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `release-notes-${result.base.name}-to-${result.head.name}.md`.replace(
      /[^a-zA-Z0-9._-]/g,
      '-'
    );
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-5xl space-y-5">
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
          <div className="flex flex-wrap items-center gap-2">
            {result && result.aheadCount > 0 && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowNotes((v) => !v)}
                className="lumos-btn inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-ink)',
                }}
              >
                <FileText className="h-3.5 w-3.5" />
                {showNotes ? 'Hide Release Notes' : 'Generate Release Notes'}
              </motion.button>
            )}
            {result && (result.aheadCount > 0 || result.behindCount > 0) && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => onHighlightComparison(result)}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent)',
                  color: 'var(--accent)',
                }}
              >
                <Eye className="h-3.5 w-3.5" />
                Highlight Divergence on Map
              </motion.button>
            )}
          </div>
        </div>

        {/* Selectors */}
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
            <SelectDropdown value={baseVal} options={options} onChange={setBaseVal} />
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
            <SelectDropdown value={headVal} options={options} onChange={setHeadVal} />
          </div>
        </div>

        {/* One-Click Release Notes Drawer */}
        <AnimatePresence>
          {showNotes && releaseNotes && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.99 }}
              transition={WIZARD_SPRING}
              className="rounded-xl border p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--accent)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                  <span className="text-xs font-semibold">
                    Generated Release Notes (Markdown)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={handleCopyNotes}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                    style={{
                      borderColor: 'var(--border-strong)',
                      backgroundColor: 'var(--bg-surface)',
                    }}
                  >
                    {copiedNotes ? (
                      <Check className="h-3.5 w-3.5" style={{ color: 'var(--sage)' }} />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedNotes ? 'Copied!' : 'Copy Markdown'}
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={handleDownloadNotes}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                    style={{
                      borderColor: 'var(--accent)',
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download .md
                  </motion.button>
                </div>
              </div>

              <pre
                className="max-h-64 overflow-auto rounded-lg border p-3.5 font-mono text-[11px] leading-relaxed whitespace-pre-wrap"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {releaseNotes}
              </pre>
            </motion.div>
          )}
        </AnimatePresence>

        {loading && <CompareSkeleton />}

        {!loading && result && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="space-y-5"
          >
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
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <span
                      className="text-[10px] font-semibold uppercase tracking-widest"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Ahead of {result.base.name}
                    </span>
                    <div
                      className="mt-1 font-mono text-2xl font-bold"
                      style={{ color: 'var(--sage)' }}
                    >
                      +{result.aheadCount}
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Only in {result.head.name}
                    </p>
                  </div>
                  <div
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
                      Behind {result.base.name}
                    </span>
                    <div
                      className="mt-1 font-mono text-2xl font-bold"
                      style={{ color: 'var(--accent)' }}
                    >
                      -{result.behindCount}
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Missing from {result.head.name}
                    </p>
                  </div>
                  <div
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
                      Merge Base
                    </span>
                    <div
                      className="mt-1 font-mono text-xl font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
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
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      {result.aheadCommits.map((c, idx) => (
                        <motion.div
                          key={c.sha}
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ ...WIZARD_SPRING, delay: Math.min(idx * 0.025, 0.25) }}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                          style={{ borderColor: 'var(--border-hairline)' }}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono shrink-0" style={{ color: 'var(--accent)' }}>
                              {c.shortSha}
                            </span>
                            <span className="truncate font-medium">{c.summary}</span>
                            {c.pullRequests.slice(0, 1).map((pr) => (
                              <a
                                key={pr.number}
                                href={pr.htmlUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px]"
                                style={{
                                  borderColor: 'var(--border-strong)',
                                  color: '#B392F0',
                                }}
                              >
                                #{pr.number}
                              </a>
                            ))}
                          </div>
                          <span className="shrink-0 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {c.authorName}
                          </span>
                        </motion.div>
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
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      {result.behindCommits.map((c, idx) => (
                        <motion.div
                          key={c.sha}
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ ...WIZARD_SPRING, delay: Math.min(idx * 0.025, 0.25) }}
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
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
