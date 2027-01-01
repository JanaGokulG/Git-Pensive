import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Plus } from 'lucide-react';
import type {
  ApiErrorPayload,
  AuthStatus,
  CommitNodeData,
  ComparisonResult,
  EnvironmentDriftItem,
  GraphPayload,
  RepoSummary,
} from '@git-pensive/shared';
import { api, ClientApiError } from './api/client';
import { SplashScreen } from './components/SplashScreen';
import { AuthGate } from './components/AuthGate';
import { Sidebar } from './components/Sidebar';
import { TopBar, type GraphViewMode, type WorkspaceTab } from './components/TopBar';
import { RailGraphView } from './components/RailGraphView';
import { GraphCanvas } from './components/GraphCanvas';
import { InspectorDrawer } from './components/InspectorDrawer';
import { EnvironmentsView } from './components/EnvironmentsView';
import { CompareView } from './components/CompareView';
import { InsightsView } from './components/InsightsView';
import { AddRepoModal } from './components/AddRepoModal';
import { TokenVaultModal } from './components/TokenVaultModal';
import { DeploymentModal } from './components/DeploymentModal';
import { ErrorPopup } from './components/ErrorPopup';
import { WizardingTourModal, TOUR_STORAGE_KEY } from './components/WizardingTourModal';
import { UpdateModal } from './components/UpdateModal';
import {
  EnvironmentsTableSkeleton,
  GraphCanvasSkeleton,
  InsightsSkeleton,
} from './components/Skeletons';
import { PensiveLogo } from './components/Icons';
import { DesktopTitleBar } from './components/DesktopTitleBar';
import { AmbientMotes, INK_TRANSITION } from './components/AmbientMotes';
import { LumosThemeWave } from './components/MagicEffects';
import type { LayoutOrientation } from './utils/layoutDag';

function toErrorPayload(err: unknown): ApiErrorPayload {
  if (err instanceof ClientApiError) return err.payload;
  return {
    code: 'FATAL',
    message: err instanceof Error ? err.message : 'Unexpected error',
    statusCode: 500,
  };
}

export function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [themePulseKey, setThemePulseKey] = useState(0);
  const [showSplash, setShowSplash] = useState(true);
  const [initialReady, setInitialReady] = useState(false);

  const [auth, setAuth] = useState<AuthStatus | null>(null);
  const [repos, setRepos] = useState<RepoSummary[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(true);
  const [selectedRepoId, setSelectedRepoId] = useState<number | null>(null);

  const [graph, setGraph] = useState<GraphPayload | null>(null);
  const [loadingGraph, setLoadingGraph] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('graph');
  const [graphMode, setGraphMode] = useState<GraphViewMode>('canvas');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('ALL');
  const [deployedOnly, setDeployedOnly] = useState(false);
  const [orientation, setOrientation] = useState<LayoutOrientation>('horizontal');

  const [selectedCommit, setSelectedCommit] = useState<CommitNodeData | null>(null);
  const [focusSha, setFocusSha] = useState<string | null>(null);
  const [highlightedShas, setHighlightedShas] = useState<Set<string>>(new Set());
  const [highlightLabel, setHighlightLabel] = useState<string | null>(null);
  const [comparePreset, setComparePreset] = useState<{ base: string; head: string } | null>(null);

  const [addRepoOpen, setAddRepoOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [hasUpdateAvailable, setHasUpdateAvailable] = useState(false);
  const [deployModalCommit, setDeployModalCommit] = useState<CommitNodeData | null | undefined>(
    undefined
  );

  const [errorState, setErrorState] = useState<{
    payload: ApiErrorPayload;
    retry?: () => void;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2800);
  }, []);

  const raiseError = useCallback((err: unknown, retry?: () => void) => {
    setErrorState({ payload: toErrorPayload(err), retry });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    void window.gitPensive?.invoke('gitPensive:setTitleBarTheme', darkMode);
  }, [darkMode]);

  const handleToggleTheme = useCallback(() => {
    setDarkMode((d) => !d);
    setThemePulseKey((k) => k + 1);
  }, []);

  const loadWorkspace = useCallback(async () => {
    setLoadingRepos(true);
    try {
      const authRes = await api.getAuthStatus();
      setAuth(authRes);
      if (authRes.authenticated) {
        const repoList = await api.listRepos();
        // Only show repositories belonging to the currently authenticated account
        const ownRepos = repoList.filter(
          (r) => !authRes.username || r.owner.toLowerCase() === authRes.username.toLowerCase()
        );
        setRepos(ownRepos);
        setSelectedRepoId((curr) => (curr !== null ? curr : ownRepos[0]?.id ?? null));
      } else {
        setRepos([]);
        setSelectedRepoId(null);
        setGraph(null);
      }
    } catch (err) {
      raiseError(err, loadWorkspace);
    } finally {
      setLoadingRepos(false);
      setInitialReady(true);
    }
  }, [raiseError]);

  useEffect(() => {
    loadWorkspace();
  }, []);

  // Automatically trigger the Harry Potter-themed tour after first-time download/launch
  useEffect(() => {
    if (!initialReady || showSplash) return;
    try {
      const completed = localStorage.getItem(TOUR_STORAGE_KEY);
      if (!completed) {
        setTourOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [initialReady, showSplash]);

  const loadGraph = useCallback(
    async (repoId: number) => {
      setLoadingGraph(true);
      setSelectedCommit(null);
      setHighlightedShas(new Set());
      setHighlightLabel(null);
      try {
        const data = await api.getGraph(repoId);
        setGraph(data);
        setSelectedBranch('ALL');
      } catch (err) {
        raiseError(err, () => loadGraph(repoId));
      } finally {
        setLoadingGraph(false);
      }
    },
    [raiseError]
  );

  useEffect(() => {
    if (auth?.authenticated && selectedRepoId !== null) {
      loadGraph(selectedRepoId);
    } else {
      setGraph(null);
    }
  }, [auth?.authenticated, selectedRepoId, loadGraph]);

  const handleSync = async () => {
    if (selectedRepoId === null) return;
    setSyncing(true);
    try {
      await api.syncRepo(selectedRepoId);
      const [updatedGraph, updatedRepos] = await Promise.all([
        api.getGraph(selectedRepoId),
        api.listRepos(),
      ]);
      setGraph(updatedGraph);
      setRepos(
        updatedRepos.filter(
          (r) => !auth?.username || r.owner.toLowerCase() === auth.username.toLowerCase()
        )
      );
      showToast('I solemnly swear this repo is up to date.');
    } catch (err) {
      raiseError(err, handleSync);
    } finally {
      setSyncing(false);
    }
  };

  const handleAddRepo = async (identifier: string) => {
    try {
      const created = await api.addRepo(identifier);
      const updatedRepos = await api.listRepos();
      setRepos(
        updatedRepos.filter(
          (r) => !auth?.username || r.owner.toLowerCase() === auth.username.toLowerCase()
        )
      );
      setSelectedRepoId(created.id);
      setActiveTab('graph');
      showToast(`Summoned ${created.name}`);
    } catch (err) {
      raiseError(err, () => handleAddRepo(identifier));
      throw err;
    }
  };

  const handleDeleteRepo = async (id: number) => {
    try {
      await api.deleteRepo(id);
      const updated = repos.filter((r) => r.id !== id);
      setRepos(updated);
      if (selectedRepoId === id) {
        setSelectedRepoId(updated[0]?.id ?? null);
      }
      showToast('Repository removed from workspace.');
    } catch (err) {
      raiseError(err);
    }
  };

  const handleSaveToken = async (token: string) => {
    try {
      const status = await api.saveToken(token);
      setAuth(status);
      const repoList = await api.listRepos();
      const ownRepos = repoList.filter(
        (r) => !status.username || r.owner.toLowerCase() === status.username.toLowerCase()
      );
      setRepos(ownRepos);
      setSelectedRepoId(ownRepos[0]?.id ?? null);
      showToast(`Vault unlocked for @${status.username}`);
    } catch (err) {
      raiseError(err);
      throw err;
    }
  };

  const handleRemoveToken = async () => {
    try {
      await api.deleteToken();
      const status = await api.getAuthStatus();
      setAuth(status);
      setRepos([]);
      setSelectedRepoId(null);
      setGraph(null);
      showToast('Signed out of GitHub account.');
    } catch (err) {
      raiseError(err);
    }
  };

  const handleCreateDeployment = async (body: {
    environment: string;
    url: string;
    commitSha?: string;
    branchName?: string;
    status: 'success' | 'pending' | 'in_progress' | 'queued' | 'failure' | 'error' | 'inactive';
    description?: string;
  }) => {
    if (!selectedRepoId) return;
    try {
      await api.createDeployment(selectedRepoId, body);
      const updated = await api.getGraph(selectedRepoId);
      setGraph(updated);
      if (selectedCommit) {
        const refreshed = updated.commits.find((c) => c.sha === selectedCommit.sha) ?? null;
        setSelectedCommit(refreshed);
      }
      showToast(`Linked ${body.environment} environment.`);
    } catch (err) {
      raiseError(err);
      throw err;
    }
  };

  const handleDeleteDeployment = async (deploymentId: number) => {
    if (!selectedRepoId) return;
    try {
      await api.deleteDeployment(selectedRepoId, deploymentId);
      const updated = await api.getGraph(selectedRepoId);
      setGraph(updated);
      if (selectedCommit) {
        const refreshed = updated.commits.find((c) => c.sha === selectedCommit.sha) ?? null;
        setSelectedCommit(refreshed);
      }
      showToast('Environment link removed.');
    } catch (err) {
      raiseError(err);
    }
  };

  const filteredCommits = useMemo(() => {
    if (!graph) return [];
    const q = searchQuery.trim().toLowerCase();
    return graph.commits.filter((c) => {
      if (selectedBranch !== 'ALL' && !c.containedInBranches.includes(selectedBranch)) {
        return false;
      }
      if (deployedOnly && c.deployments.length === 0) {
        return false;
      }
      if (
        q &&
        !c.sha.toLowerCase().includes(q) &&
        !c.message.toLowerCase().includes(q) &&
        !c.authorName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [graph, searchQuery, selectedBranch, deployedOnly]);

  const trackedFullNames = useMemo(() => new Set(repos.map((r) => r.fullName)), [repos]);

  const handleLocateCommit = (sha: string) => {
    setActiveTab('graph');
    setSelectedBranch('ALL');
    setDeployedOnly(false);
    setSearchQuery('');
    setFocusSha(sha);
    const match = graph?.commits.find((c) => c.sha === sha) ?? null;
    if (match) setSelectedCommit(match);
    setTimeout(() => setFocusSha(null), 900);
  };

  const handleHighlightComparison = (res: ComparisonResult) => {
    setHighlightedShas(new Set(res.highlightedShas));
    setHighlightLabel(`${res.base.name} ↔ ${res.head.name}`);
    setActiveTab('graph');
  };

  const handleInspectDrift = (drift: EnvironmentDriftItem) => {
    setComparePreset({
      base: `${drift.baseType}:${drift.baseName}`,
      head: `${drift.headType}:${drift.headName}`,
    });
    setActiveTab('compare');
  };

  // Authentication-first gate: require GitHub account connection before workspace
  if (initialReady && !auth?.authenticated) {
    return (
      <MotionConfig reducedMotion="user">
        <div
          className="flex h-screen w-screen flex-col overflow-hidden"
          style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
        >
          <DesktopTitleBar />
          <div className="relative flex-1 min-h-0 overflow-hidden">
            {showSplash && <SplashScreen ready={initialReady} onFinish={() => setShowSplash(false)} />}
            <AuthGate
              darkMode={darkMode}
              onToggleTheme={handleToggleTheme}
              onConnect={handleSaveToken}
              onOpenTour={() => setTourOpen(true)}
              onCheckUpdates={() => setUpdateModalOpen(true)}
            />
          </div>
        </div>
        <LumosThemeWave pulseKey={themePulseKey} isLight={!darkMode} />
        <WizardingTourModal open={tourOpen} onClose={() => setTourOpen(false)} />
        <UpdateModal
          open={updateModalOpen}
          onClose={() => setUpdateModalOpen(false)}
          onUpdateStatusChange={setHasUpdateAvailable}
          onToast={showToast}
        />
        <ErrorPopup
          error={errorState?.payload ?? null}
          onClose={() => setErrorState(null)}
          onRetry={errorState?.retry}
        />
        <AnimatePresence>
          {toast && (
            <motion.div
              key="auth-toast"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border px-4 py-2 text-xs font-medium shadow-xl"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    );
  }

  const activeRepoSummary = graph?.repo ?? repos.find((r) => r.id === selectedRepoId) ?? null;

  return (
    <MotionConfig reducedMotion="user">
    <div
      className="flex h-screen w-screen flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <DesktopTitleBar activeRepoName={activeRepoSummary?.fullName} />
      <div className="flex flex-1 min-h-0 overflow-hidden">
      {showSplash && <SplashScreen ready={initialReady} onFinish={() => setShowSplash(false)} />}

      <Sidebar
        repos={repos}
        loadingRepos={loadingRepos}
        selectedRepoId={selectedRepoId}
        auth={auth}
        darkMode={darkMode}
        onSelectRepo={(id) => {
          setSelectedRepoId(id);
          setActiveTab('graph');
        }}
        onDeleteRepo={handleDeleteRepo}
        onOpenAddRepo={() => setAddRepoOpen(true)}
        onOpenVault={() => setVaultOpen(true)}
        onToggleTheme={handleToggleTheme}
      />
      <LumosThemeWave pulseKey={themePulseKey} isLight={!darkMode} />

      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <TopBar
          repo={graph?.repo ?? repos.find((r) => r.id === selectedRepoId) ?? null}
          branches={graph?.branches ?? []}
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          graphMode={graphMode}
          onChangeGraphMode={setGraphMode}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedBranch={selectedBranch}
          onBranchChange={setSelectedBranch}
          deployedOnly={deployedOnly}
          onToggleDeployedOnly={() => setDeployedOnly((v) => !v)}
          orientation={orientation}
          onToggleOrientation={() =>
            setOrientation((o) => (o === 'vertical' ? 'horizontal' : 'vertical'))
          }
          syncing={syncing}
          onSync={handleSync}
          onOpenTour={() => setTourOpen(true)}
          onCheckUpdates={() => setUpdateModalOpen(true)}
          hasUpdateAvailable={hasUpdateAvailable}
        />

        <main className="relative flex-1 overflow-hidden">
          {loadingGraph ? (
            activeTab === 'environments' ? (
              <EnvironmentsTableSkeleton />
            ) : activeTab === 'insights' ? (
              <InsightsSkeleton />
            ) : (
              <GraphCanvasSkeleton />
            )
          ) : !graph ? (
            <div className="relative flex h-full flex-col items-center justify-center p-8 text-center">
              <AmbientMotes count={8} />
              <motion.div
                initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={INK_TRANSITION}
                className="relative z-10 flex flex-col items-center"
              >
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-xl border mb-5"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <PensiveLogo className="h-10 w-10" />
                </div>
                <h2 className="font-serif-display text-2xl tracking-tight">All is quiet here.</h2>
                <p
                  className="mt-2 max-w-md text-xs leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Select one of your GitHub repositories under{' '}
                  <span className="font-mono" style={{ color: 'var(--accent)' }}>
                    @{auth?.username}
                  </span>{' '}
                  to surface its multi-branch commit lineage and live deployment URLs.
                </p>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setAddRepoOpen(true)}
                  className="lumos-btn mt-6 inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }}
                >
                  <Plus className="h-4 w-4" />
                  Browse Your Repositories
                </motion.button>
              </motion.div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={`${graph.repo.id}-${activeTab}-${activeTab === 'graph' ? graphMode : ''}`}
                initial={{ opacity: 0, y: 6, filter: 'blur(3px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -4, filter: 'blur(3px)' }}
                transition={INK_TRANSITION}
                className="h-full w-full"
              >
                {activeTab === 'graph' ? (
                  graphMode === 'rail' ? (
                    <RailGraphView
                      graph={graph}
                      filteredCommits={filteredCommits}
                      selectedSha={selectedCommit?.sha ?? null}
                      focusSha={focusSha}
                      selectedBranch={selectedBranch}
                      onSelectBranch={setSelectedBranch}
                      highlightedShas={highlightedShas}
                      highlightLabel={highlightLabel}
                      onClearHighlight={() => {
                        setHighlightedShas(new Set());
                        setHighlightLabel(null);
                      }}
                      onSelectCommit={setSelectedCommit}
                    />
                  ) : (
                    <GraphCanvas
                      graph={graph}
                      filteredCommits={filteredCommits}
                      orientation={orientation}
                      selectedSha={selectedCommit?.sha ?? null}
                      focusSha={focusSha}
                      highlightedShas={highlightedShas}
                      highlightLabel={highlightLabel}
                      onClearHighlight={() => {
                        setHighlightedShas(new Set());
                        setHighlightLabel(null);
                      }}
                      onSelectCommit={setSelectedCommit}
                      darkMode={darkMode}
                    />
                  )
                ) : activeTab === 'environments' ? (
                  <EnvironmentsView
                    graph={graph}
                    onLocateCommit={handleLocateCommit}
                    onOpenAddModal={() => setDeployModalCommit(null)}
                    onDeleteDeployment={handleDeleteDeployment}
                  />
                ) : activeTab === 'compare' ? (
                  <CompareView
                    graph={graph}
                    initialBase={comparePreset?.base}
                    initialHead={comparePreset?.head}
                    onHighlightComparison={handleHighlightComparison}
                    onError={(err) => raiseError(err)}
                  />
                ) : (
                  <InsightsView
                    repoId={graph.repo.id}
                    onLocateCommit={handleLocateCommit}
                    onInspectDrift={handleInspectDrift}
                    onError={(err) => raiseError(err)}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}

          {activeTab === 'graph' && graph && (
            <InspectorDrawer
              commit={selectedCommit}
              branches={graph.branches}
              onClose={() => setSelectedCommit(null)}
              onAddDeployment={(c) => setDeployModalCommit(c)}
              onDeleteDeployment={handleDeleteDeployment}
            />
          )}
        </main>
      </div>

      <AddRepoModal
        open={addRepoOpen}
        auth={auth}
        trackedFullNames={trackedFullNames}
        onClose={() => setAddRepoOpen(false)}
        onAddRepo={handleAddRepo}
        onError={(err) => raiseError(err)}
      />

      <TokenVaultModal
        open={vaultOpen}
        auth={auth}
        onClose={() => setVaultOpen(false)}
        onSaveToken={handleSaveToken}
        onRemoveToken={handleRemoveToken}
      />

      <DeploymentModal
        open={deployModalCommit !== undefined}
        branches={graph?.branches ?? []}
        initialCommit={deployModalCommit ?? null}
        onClose={() => setDeployModalCommit(undefined)}
        onSubmit={handleCreateDeployment}
      />

      <ErrorPopup
        error={errorState?.payload ?? null}
        onClose={() => setErrorState(null)}
        onRetry={errorState?.retry}
        onOpenSettings={() => setVaultOpen(true)}
      />

      <WizardingTourModal open={tourOpen} onClose={() => setTourOpen(false)} />

      <UpdateModal
        open={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onUpdateStatusChange={setHasUpdateAvailable}
        onToast={showToast}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            key="main-toast"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border px-4 py-2 text-xs font-medium shadow-xl"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
    </MotionConfig>
  );
}
