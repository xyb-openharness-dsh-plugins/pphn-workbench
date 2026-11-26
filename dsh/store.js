import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA_PATH = resolve(ROOT, 'schema', '0001_initial.sql');

export function isUnsafeRootDir(dir) {
  const p = String(dir || '').trim().replace(/\/+$/, '');
  if (!p) return true;
  if (p === '/' || p === '/tmp' || p === '/private/tmp') return true;
  if (/^\/Users\/[^/]+$/.test(p)) return true;
  if (/^\/Users\/[^/]+\/(Desktop|Downloads)$/i.test(p)) return true;
  if (/^[A-Za-z]:\\(Users\\[^\\]+)?(\\(Desktop|Downloads))?$/i.test(p)) return true;
  const home = (process.env.HOME || '').replace(/\/+$/, '');
  if (home && (p === home || p === `${home}/Desktop` || p === `${home}/Downloads`)) return true;
  return false;
}

export function openStore(dbPath) {
  mkdirSync(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(readFileSync(SCHEMA_PATH, 'utf8'));
  return db;
}

export function getSetting(db, key) {
  const row = db.prepare('SELECT value FROM app_setting WHERE key = ?').get(key);
  return row ? row.value : null;
}

export function setSetting(db, key, value) {
  const now = new Date().toISOString();
  db.prepare(`INSERT INTO app_setting (key, value, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`)
    .run(key, String(value ?? ''), now);
}

export function openTrialSnapshotDb(rootDir = ROOT) {
  const p = resolve(rootDir, 'research', 'pphn', 'pphn_trials_2026.sqlite');
  if (!existsSync(p)) return null;
  return new DatabaseSync(p, { readOnly: true });
}
