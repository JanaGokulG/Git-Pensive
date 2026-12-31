import type {
  BranchInfo,
  CommitNodeData,
  ComparisonResult,
  ComparisonTarget,
  DeploymentRecord,
  EnvironmentSummary,
  GraphEdgeData,
  GraphPayload,
  RepoSummary,
} from '@git-pensive/shared';

export interface RawCommitRow {
  sha: string;
  message: string;
  authorName: string;
  authorEmail: string | null;
  authorAvatar: string | null;
  committedAt: Date | string;
  parentShas: string[];
  htmlUrl: string;
}

const BRANCH_PALETTE = [
  '#C8A25A', // burnished brass (default/main)
  '#5EA37A', // sage (feature)
  '#6B9AC4', // archival steel-blue (staging/dev)
  '#C9645B', // terracotta (hotfix)
  '#A584C4', // muted plum
  '#4EA8A1', // verdigris teal
  '#D48B54', // warm copper
  '#8B9C6B', // olive
];

export function pickBranchColor(branchName: string, defaultBranch: string, index: number): string {
  const lower = branchName.toLowerCase();
  if (branchName === defaultBranch || lower === 'main' || lower === 'master' || lower === 'production') {
    return '#C8A25A';
  }
  if (lower.includes('stag') || lower === 'develop' || lower === 'dev' || lower === 'qa') {
    return '#6B9AC4';
  }
  if (lower.startsWith('hotfix') || lower.startsWith('fix') || lower.startsWith('bugfix')) {
    return '#C9645B';
  }
  if (lower.startsWith('feature') || lower.startsWith('feat')) {
    return '#5EA37A';
  }
  return BRANCH_PALETTE[(index + 2) % BRANCH_PALETTE.length];
}

export function sortBranchesPriority(branches: BranchInfo[], defaultBranch: string): BranchInfo[] {
  return [...branches].sort((a, b) => {
    const score = (br: BranchInfo) => {
      const lower = br.name.toLowerCase();
      if (br.name === defaultBranch) return 0;
      if (lower === 'production' || lower === 'main' || lower === 'master') return 1;
      if (lower === 'staging' || lower === 'develop' || lower === 'dev') return 2;
      if (lower.startsWith('hotfix')) return 3;
      if (lower.startsWith('release')) return 4;
      return 5;
    };
    const diff = score(a) - score(b);
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name);
  });
}

function getReachableSet(startSha: string, commitMap: Map<string, RawCommitRow>): Set<string> {
  const visited = new Set<string>();
  const stack = [startSha];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (visited.has(current)) continue;
    const node = commitMap.get(current);
    if (!node) continue;
    visited.add(current);
    for (const parent of node.parentShas) {
      if (commitMap.has(parent) && !visited.has(parent)) {
        stack.push(parent);
      }
    }
  }
  return visited;
}

export function buildGraphPayload(
  repo: RepoSummary,
  rawBranches: BranchInfo[],
  rawCommits: RawCommitRow[],
  deployments: DeploymentRecord[]
): GraphPayload {
  const sortedBranches = sortBranchesPriority(rawBranches, repo.defaultBranch);
  const branchIndexByName = new Map<string, number>();
  const branchColorByName = new Map<string, string>();
  const headBranchesBySha = new Map<string, string[]>();

  sortedBranches.forEach((b, idx) => {
    branchIndexByName.set(b.name, idx);
    branchColorByName.set(b.name, b.color);
    const list = headBranchesBySha.get(b.headSha) ?? [];
    list.push(b.name);
    headBranchesBySha.set(b.headSha, list);
  });

  const commitMap = new Map<string, RawCommitRow>();
  for (const c of rawCommits) {
    commitMap.set(c.sha, c);
  }

  // Compute reachability from each branch HEAD
  const reachableByBranch = new Map<string, Set<string>>();
  for (const b of sortedBranches) {
    reachableByBranch.set(b.name, getReachableSet(b.headSha, commitMap));
  }

  // Map deployments to commits (resolve branch-pinned manual deployments to current branch HEAD if commitSha matches or is branch ref)
  const deploymentsBySha = new Map<string, DeploymentRecord[]>();
  const branchHeadByName = new Map<string, string>();
  for (const b of sortedBranches) {
    branchHeadByName.set(b.name, b.headSha);
  }

  for (const d of deployments) {
    let targetSha = d.commitSha;
    if (d.source === 'manual' && !commitMap.has(targetSha) && d.branchName && branchHeadByName.has(d.branchName)) {
      targetSha = branchHeadByName.get(d.branchName)!;
    }
    const list = deploymentsBySha.get(targetSha) ?? [];
    list.push(d);
    deploymentsBySha.set(targetSha, list);
  }

  // Build child lookup
  const childrenBySha = new Map<string, string[]>();
  for (const c of rawCommits) {
    for (const parentSha of c.parentShas) {
      if (commitMap.has(parentSha)) {
        const list = childrenBySha.get(parentSha) ?? [];
        list.push(c.sha);
        childrenBySha.set(parentSha, list);
      }
    }
  }

  // Sort commits newest-first
  const sortedCommits = [...rawCommits].sort(
    (a, b) => new Date(b.committedAt).getTime() - new Date(a.committedAt).getTime()
  );

  // Assign primary branch & lane to each commit based on highest-priority branch reaching it
  const nodes: CommitNodeData[] = [];
  const laneBySha = new Map<string, number>();
  const primaryBranchBySha = new Map<string, string>();

  // First pass: trace first-parent spine of each branch in priority order so main stays on lane 0
  for (let bIdx = 0; bIdx < sortedBranches.length; bIdx++) {
    const b = sortedBranches[bIdx];
    let curr: string | undefined = b.headSha;
    const seen = new Set<string>();
    while (curr && commitMap.has(curr) && !seen.has(curr)) {
      seen.add(curr);
      if (!primaryBranchBySha.has(curr)) {
        primaryBranchBySha.set(curr, b.name);
        laneBySha.set(curr, bIdx);
      }
      const node: RawCommitRow | undefined = commitMap.get(curr);
      curr = node?.parentShas[0];
    }
  }

  for (const c of sortedCommits) {
    const containedIn: string[] = [];
    for (const b of sortedBranches) {
      if (reachableByBranch.get(b.name)?.has(c.sha)) {
        containedIn.push(b.name);
      }
    }

    const primaryBranch =
      primaryBranchBySha.get(c.sha) ?? containedIn[0] ?? repo.defaultBranch;
    const lane = laneBySha.get(c.sha) ?? branchIndexByName.get(primaryBranch) ?? 0;
    const visibleParents = c.parentShas.filter((p) => commitMap.has(p));
    const childShas = childrenBySha.get(c.sha) ?? [];
    const summary = c.message.split('\n')[0].trim();

    nodes.push({
      sha: c.sha,
      shortSha: c.sha.slice(0, 7),
      message: c.message,
      summary,
      authorName: c.authorName,
      authorEmail: c.authorEmail,
      authorAvatar: c.authorAvatar,
      committedAt:
        c.committedAt instanceof Date ? c.committedAt.toISOString() : c.committedAt,
      parentShas: visibleParents,
      childShas,
      headBranches: headBranchesBySha.get(c.sha) ?? [],
      containedInBranches: containedIn,
      primaryBranch,
      lane,
      isMerge: c.parentShas.length > 1,
      isDivergence: childShas.length > 1,
      deployments: deploymentsBySha.get(c.sha) ?? [],
      htmlUrl: c.htmlUrl,
    });
  }

  // Build edges (parent -> child so flow moves forward in history, or child -> parent; we use child -> parent for top-down timeline & label clearly)
  const edges: GraphEdgeData[] = [];
  for (const node of nodes) {
    node.parentShas.forEach((parentSha, idx) => {
      const isMergeEdge = idx > 0;
      const edgeColor = isMergeEdge
        ? branchColorByName.get(primaryBranchBySha.get(parentSha) ?? node.primaryBranch) ?? '#94a3b8'
        : branchColorByName.get(node.primaryBranch) ?? '#818cf8';
      edges.push({
        id: `${node.sha}->${parentSha}`,
        source: node.sha,
        target: parentSha,
        color: edgeColor,
        isMergeEdge,
      });
    });
  }

  // Build Environment Summaries (group by environment, latest updatedAt wins)
  const envMap = new Map<string, DeploymentRecord>();
  const sortedDeployments = [...deployments].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
  for (const d of sortedDeployments) {
    if (!envMap.has(d.environment)) {
      envMap.set(d.environment, d);
    }
  }

  const environments: EnvironmentSummary[] = [];
  for (const [environment, latestDeployment] of envMap.entries()) {
    const targetBranch =
      latestDeployment.branchName && branchHeadByName.has(latestDeployment.branchName)
        ? latestDeployment.branchName
        : null;
    const targetBranchHeadSha = targetBranch ? branchHeadByName.get(targetBranch)! : null;

    let commitsBehindHead = 0;
    let isStale = false;

    if (targetBranchHeadSha && targetBranchHeadSha !== latestDeployment.commitSha) {
      const headReachable = getReachableSet(targetBranchHeadSha, commitMap);
      const depReachable = getReachableSet(latestDeployment.commitSha, commitMap);
      for (const sha of headReachable) {
        if (!depReachable.has(sha)) {
          commitsBehindHead++;
        }
      }
      isStale = commitsBehindHead > 0;
    }

    environments.push({
      environment,
      latestDeployment,
      isStale,
      commitsBehindHead,
      targetBranchHeadSha,
    });
  }

  environments.sort((a, b) => a.environment.localeCompare(b.environment));

  return {
    repo,
    branches: sortedBranches,
    commits: nodes,
    edges,
    deployments: sortedDeployments,
    environments,
  };
}

export function compareGraphTargets(
  graph: GraphPayload,
  base: ComparisonTarget,
  head: ComparisonTarget
): ComparisonResult {
  const commitMap = new Map<string, RawCommitRow>();
  const nodeMap = new Map<string, CommitNodeData>();

  for (const c of graph.commits) {
    nodeMap.set(c.sha, c);
    commitMap.set(c.sha, {
      sha: c.sha,
      message: c.message,
      authorName: c.authorName,
      authorEmail: c.authorEmail,
      authorAvatar: c.authorAvatar,
      committedAt: c.committedAt,
      parentShas: c.parentShas,
      htmlUrl: c.htmlUrl,
    });
  }

  const baseReachable = getReachableSet(base.sha, commitMap);
  const headReachable = getReachableSet(head.sha, commitMap);

  const aheadCommits: CommitNodeData[] = [];
  const behindCommits: CommitNodeData[] = [];
  const commonShas: CommitNodeData[] = [];

  for (const sha of headReachable) {
    const node = nodeMap.get(sha);
    if (!node) continue;
    if (!baseReachable.has(sha)) {
      aheadCommits.push(node);
    } else {
      commonShas.push(node);
    }
  }

  for (const sha of baseReachable) {
    const node = nodeMap.get(sha);
    if (!node) continue;
    if (!headReachable.has(sha)) {
      behindCommits.push(node);
    }
  }

  const byDateDesc = (a: CommitNodeData, b: CommitNodeData) =>
    new Date(b.committedAt).getTime() - new Date(a.committedAt).getTime();

  aheadCommits.sort(byDateDesc);
  behindCommits.sort(byDateDesc);
  commonShas.sort(byDateDesc);

  const mergeBaseSha = commonShas[0]?.sha ?? null;

  const highlighted = new Set<string>([base.sha, head.sha]);
  if (mergeBaseSha) highlighted.add(mergeBaseSha);
  for (const c of aheadCommits) highlighted.add(c.sha);
  for (const c of behindCommits) highlighted.add(c.sha);

  return {
    base,
    head,
    mergeBaseSha,
    aheadCount: aheadCommits.length,
    behindCount: behindCommits.length,
    aheadCommits,
    behindCommits,
    highlightedShas: Array.from(highlighted),
  };
}

