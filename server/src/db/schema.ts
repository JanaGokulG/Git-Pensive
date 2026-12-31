import {
  pgTable,
  serial,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import type { PullRequestBadge } from '@git-pensive/shared';

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const repositories = pgTable(
  'repositories',
  {
    id: serial('id').primaryKey(),
    owner: text('owner').notNull(),
    name: text('name').notNull(),
    fullName: text('full_name').notNull(),
    description: text('description'),
    isPrivate: boolean('is_private').default(false).notNull(),
    defaultBranch: text('default_branch').default('main').notNull(),
    htmlUrl: text('html_url').notNull(),
    lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('repositories_full_name_idx').on(table.fullName)]
);

export const branches = pgTable(
  'branches',
  {
    id: serial('id').primaryKey(),
    repoId: integer('repo_id')
      .notNull()
      .references(() => repositories.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    headSha: text('head_sha').notNull(),
    isProtected: boolean('is_protected').default(false).notNull(),
    color: text('color').notNull(),
  },
  (table) => [uniqueIndex('branches_repo_name_idx').on(table.repoId, table.name)]
);

export const commits = pgTable(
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
    committedAt: timestamp('committed_at', { withTimezone: true }).notNull(),
    parentShas: jsonb('parent_shas').$type<string[]>().notNull().default([]),
    ciStatus: text('ci_status'),
    ciSummary: text('ci_summary'),
    ciUrl: text('ci_url'),
    pullRequests: jsonb('pull_requests').$type<PullRequestBadge[]>().notNull().default([]),
    htmlUrl: text('html_url').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.repoId, table.sha] }),
    index('commits_repo_time_idx').on(table.repoId, table.committedAt),
  ]
);

export const deployments = pgTable(
  'deployments',
  {
    id: serial('id').primaryKey(),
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
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('deployments_repo_env_idx').on(table.repoId, table.environment),
    index('deployments_repo_sha_idx').on(table.repoId, table.commitSha),
  ]
);

