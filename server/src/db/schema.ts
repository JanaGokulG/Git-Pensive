import {
  sqliteTable,
  text,
  integer,
  primaryKey,
  uniqueIndex,
  index,
} from 'drizzle-orm/sqlite-core';
import type { PullRequestBadge } from '@git-pensive/shared';

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const repositories = sqliteTable(
  'repositories',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    owner: text('owner').notNull(),
    name: text('name').notNull(),
    fullName: text('full_name').notNull(),
    description: text('description'),
    isPrivate: integer('is_private', { mode: 'boolean' }).default(false).notNull(),
    defaultBranch: text('default_branch').default('main').notNull(),
    htmlUrl: text('html_url').notNull(),
    lastSyncedAt: integer('last_synced_at', { mode: 'timestamp_ms' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [uniqueIndex('repositories_full_name_idx').on(table.fullName)]
);

export const branches = sqliteTable(
  'branches',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    repoId: integer('repo_id')
      .notNull()
      .references(() => repositories.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    headSha: text('head_sha').notNull(),
    isProtected: integer('is_protected', { mode: 'boolean' }).default(false).notNull(),
    color: text('color').notNull(),
  },
  (table) => [uniqueIndex('branches_repo_name_idx').on(table.repoId, table.name)]
);

export const commits = sqliteTable(
  'commits',
  {
    repoId: integer('repo_id')
      .notNull()
      .references(() => repositories.id, { onDelete: 'cascade' }),
    sha: text('sha').notNull(),
    message: text('message').notNull(),
    authorName: text('author_name').notNull(),
    authorEmail: text('author_email'),
    authorAvatar: text('author_avatar'),
    committedAt: integer('committed_at', { mode: 'timestamp_ms' }).notNull(),
    parentShas: text('parent_shas', { mode: 'json' }).$type<string[]>().notNull().default([]),
    ciStatus: text('ci_status'),
    ciSummary: text('ci_summary'),
    ciUrl: text('ci_url'),
    pullRequests: text('pull_requests', { mode: 'json' })
      .$type<PullRequestBadge[]>()
      .notNull()
      .default([]),
    htmlUrl: text('html_url').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.repoId, table.sha] }),
    index('commits_repo_time_idx').on(table.repoId, table.committedAt),
  ]
);

export const deployments = sqliteTable(
  'deployments',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    repoId: integer('repo_id')
      .notNull()
      .references(() => repositories.id, { onDelete: 'cascade' }),
    source: text('source').notNull(), // 'github' | 'manual'
    githubDeploymentId: text('github_deployment_id'),
    environment: text('environment').notNull(),
    commitSha: text('commit_sha').notNull(),
    branchName: text('branch_name'),
    url: text('url'),
    status: text('status').notNull().default('success'),
    creator: text('creator'),
    description: text('description'),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index('deployments_repo_env_idx').on(table.repoId, table.environment),
    index('deployments_repo_sha_idx').on(table.repoId, table.commitSha),
  ]
);
