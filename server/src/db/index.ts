import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

const connectionString =
  process.env.DATABASE_URL || 'postgres://gitpensive:gitpensive_secret@localhost:5432/gitpensive';

export const pool = new Pool({
  connectionString,
  max: 10,
});

export const db = drizzle(pool, { schema });

export async function initDatabase(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS repositories (
      id SERIAL PRIMARY KEY,
      owner TEXT NOT NULL,
      name TEXT NOT NULL,
      full_name TEXT NOT NULL UNIQUE,
      description TEXT,
      is_private BOOLEAN NOT NULL DEFAULT FALSE,
      default_branch TEXT NOT NULL DEFAULT 'main',
      html_url TEXT NOT NULL,
      last_synced_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS branches (
      id SERIAL PRIMARY KEY,
      repo_id INTEGER NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      head_sha TEXT NOT NULL,
      is_protected BOOLEAN NOT NULL DEFAULT FALSE,
      color TEXT NOT NULL,
      UNIQUE (repo_id, name)
    );

    CREATE TABLE IF NOT EXISTS commits (
      repo_id INTEGER NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
      sha TEXT NOT NULL,
      message TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_email TEXT,
      author_avatar TEXT,
      committed_at TIMESTAMPTZ NOT NULL,
      parent_shas JSONB NOT NULL DEFAULT '[]'::jsonb,
      ci_status TEXT,
      ci_summary TEXT,
      ci_url TEXT,
      pull_requests JSONB NOT NULL DEFAULT '[]'::jsonb,
      html_url TEXT NOT NULL,
      PRIMARY KEY (repo_id, sha)
    );

    ALTER TABLE commits ADD COLUMN IF NOT EXISTS ci_status TEXT;
    ALTER TABLE commits ADD COLUMN IF NOT EXISTS ci_summary TEXT;
    ALTER TABLE commits ADD COLUMN IF NOT EXISTS ci_url TEXT;
    ALTER TABLE commits ADD COLUMN IF NOT EXISTS pull_requests JSONB NOT NULL DEFAULT '[]'::jsonb;

    CREATE INDEX IF NOT EXISTS commits_repo_time_idx ON commits (repo_id, committed_at DESC);

    CREATE TABLE IF NOT EXISTS deployments (
      id SERIAL PRIMARY KEY,
      repo_id INTEGER NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
      source TEXT NOT NULL,
      github_deployment_id TEXT,
      environment TEXT NOT NULL,
      commit_sha TEXT NOT NULL,
      branch_name TEXT,
      url TEXT,
      status TEXT NOT NULL DEFAULT 'success',
      creator TEXT,
      description TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS deployments_repo_env_idx ON deployments (repo_id, environment);
    CREATE INDEX IF NOT EXISTS deployments_repo_sha_idx ON deployments (repo_id, commit_sha);
  `);
}

export async function checkDbHealth(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

