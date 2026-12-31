import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { drizzle, type SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import * as schema from './schema.js';

type AppDatabase = SqliteRemoteDatabase<typeof schema>;

let sqliteInstance: DatabaseSync | null = null;
let drizzleInstance: AppDatabase | null = null;
let activeDbPath: string | null = null;

function resolveDbPath(customDataDir?: string): string {
  const dataDir = customDataDir || process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, 'gitpensive.db');
}

function normalizeParams(params: unknown[]): SQLInputValue[] {
  return params.map((value): SQLInputValue => {
    if (value === undefined || value === null) return null;
    if (typeof value === 'boolean') return value ? 1 : 0;
    if (value instanceof Date) return value.getTime();
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'bigint' ||
      value instanceof Uint8Array
    ) {
      return value;
    }
    return JSON.stringify(value);
  });
}

function createDrizzleAdapter(sqlite: DatabaseSync): AppDatabase {
  return drizzle(
    async (sqlQuery, params, method) => {
      const stmt = sqlite.prepare(sqlQuery);
      const bound = normalizeParams(params);

      if (method === 'run') {
        stmt.run(...bound);
        return { rows: [] };
      }

      if (method === 'get') {
        const row = stmt.get(...bound) as Record<string, unknown> | undefined;
        return { rows: row ? Object.values(row) : (undefined as unknown as unknown[]) };
      }

      const rows = stmt.all(...bound) as Array<Record<string, unknown>>;
      return { rows: rows.map((row) => Object.values(row)) };
    },
    { schema }
  );
}

function ensureConnection(customDataDir?: string): { sqlite: DatabaseSync; db: AppDatabase } {
  if (!customDataDir && sqliteInstance && drizzleInstance) {
    return { sqlite: sqliteInstance, db: drizzleInstance };
  }

  const targetPath = resolveDbPath(customDataDir);
  if (sqliteInstance && drizzleInstance && activeDbPath === targetPath) {
    return { sqlite: sqliteInstance, db: drizzleInstance };
  }

  if (sqliteInstance) {
    sqliteInstance.close();
  }

  const sqlite = new DatabaseSync(targetPath);
  sqlite.exec('PRAGMA journal_mode = WAL;');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec('PRAGMA synchronous = NORMAL;');

  sqliteInstance = sqlite;
  drizzleInstance = createDrizzleAdapter(sqlite);
  activeDbPath = targetPath;
  return { sqlite, db: drizzleInstance };
}

export const db: AppDatabase = new Proxy({} as AppDatabase, {
  get(_target, prop, receiver) {
    const instance = ensureConnection().db;
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});

export async function initDatabase(customDataDir?: string): Promise<void> {
  const { sqlite } = ensureConnection(customDataDir);

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
    );

    CREATE TABLE IF NOT EXISTS repositories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner TEXT NOT NULL,
      name TEXT NOT NULL,
      full_name TEXT NOT NULL UNIQUE,
      description TEXT,
      is_private INTEGER NOT NULL DEFAULT 0,
      default_branch TEXT NOT NULL DEFAULT 'main',
      html_url TEXT NOT NULL,
      last_synced_at INTEGER,
      created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
    );

    CREATE TABLE IF NOT EXISTS branches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      repo_id INTEGER NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      head_sha TEXT NOT NULL,
      is_protected INTEGER NOT NULL DEFAULT 0,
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
      committed_at INTEGER NOT NULL,
      parent_shas TEXT NOT NULL DEFAULT '[]',
      ci_status TEXT,
      ci_summary TEXT,
      ci_url TEXT,
      pull_requests TEXT NOT NULL DEFAULT '[]',
      html_url TEXT NOT NULL,
      PRIMARY KEY (repo_id, sha)
    );

    CREATE INDEX IF NOT EXISTS commits_repo_time_idx ON commits (repo_id, committed_at DESC);

    CREATE TABLE IF NOT EXISTS deployments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
    );

    CREATE INDEX IF NOT EXISTS deployments_repo_env_idx ON deployments (repo_id, environment);
    CREATE INDEX IF NOT EXISTS deployments_repo_sha_idx ON deployments (repo_id, commit_sha);
  `);
}

export async function checkDbHealth(): Promise<boolean> {
  try {
    const { sqlite } = ensureConnection();
    sqlite.prepare('SELECT 1').get();
    return true;
  } catch {
    return false;
  }
}

export function closeDatabase(): void {
  if (sqliteInstance) {
    sqliteInstance.close();
    sqliteInstance = null;
    drizzleInstance = null;
    activeDbPath = null;
  }
}
