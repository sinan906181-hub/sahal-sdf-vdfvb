import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';
import type { PortfolioData } from '../src/types/portfolio.ts';

export type StorageKind = 'postgres' | 'upstash-redis' | 'file' | 'ephemeral';

export interface StorageInfo {
  kind: StorageKind;
  label: string;
  persistent: boolean;
}

export interface StoredAdminAuth {
  username?: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt?: string;
  passwordVersion?: number;
}

export interface StoredUserAccount {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'editor';
  salt: string;
  passwordHash: string;
  active: boolean;
  passwordVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUserAccount {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'editor';
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredMediaBlob {
  id: string;
  name: string;
  mimeType: string;
  type: 'image' | 'video';
  dataBase64: string;
  uploadedAt: string;
}

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const POSTGRES_URL = (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
const REDIS_REST_URL = (
  process.env.UPSTASH_REDIS_REST_URL ||
  process.env.KV_REST_API_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '');
const REDIS_REST_TOKEN = (
  process.env.UPSTASH_REDIS_REST_TOKEN ||
  process.env.KV_REST_API_TOKEN ||
  ''
).trim();

const BASE_DATA_DIR = IS_VERCEL
  ? path.join('/tmp', 'sahal-portfolio-data')
  : path.resolve(process.cwd(), 'data');

export const UPLOADS_DIR = path.join(BASE_DATA_DIR, 'uploads');
const PORTFOLIO_FILE = path.join(BASE_DATA_DIR, 'portfolio.json');
const ADMIN_AUTH_FILE = path.join(BASE_DATA_DIR, 'admin-auth.json');
const USERS_FILE = path.join(BASE_DATA_DIR, 'users.json');

const REDIS_KEYS = {
  portfolio: 'sahal:portfolio:v1',
  adminAuth: 'sahal:admin_auth:v1',
  users: 'sahal:users:v1',
  mediaPrefix: 'sahal:media:v1:',
} as const;

let pgPool: Pool | null = null;
let pgSchemaReady: Promise<void> | null = null;

export function getStorageInfo(): StorageInfo {
  if (POSTGRES_URL) {
    return { kind: 'postgres', label: 'PostgreSQL Database', persistent: true };
  }
  if (REDIS_REST_URL && REDIS_REST_TOKEN) {
    return { kind: 'upstash-redis', label: 'Upstash Redis / KV', persistent: true };
  }
  if (IS_VERCEL) {
    return {
      kind: 'ephemeral',
      label: 'Temporary Serverless Storage (configure DATABASE_URL or KV)',
      persistent: false,
    };
  }
  return { kind: 'file', label: 'Local Persistent Data Folder', persistent: true };
}

export function getUploadsDir(): string {
  ensureLocalDirs();
  return UPLOADS_DIR;
}

function ensureLocalDirs(): void {
  if (!fs.existsSync(BASE_DATA_DIR)) {
    fs.mkdirSync(BASE_DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function writeJsonAtomic(filePath: string, payload: unknown, mode?: number): void {
  ensureLocalDirs();
  const tmpFile = path.join(
    path.dirname(filePath),
    `.${path.basename(filePath)}.${crypto.randomBytes(6).toString('hex')}.tmp`
  );
  fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), {
    encoding: 'utf8',
    ...(mode ? { mode } : {}),
  });
  fs.renameSync(tmpFile, filePath);
}

function getPgPool(): Pool {
  if (!pgPool) {
    const isLocal =
      POSTGRES_URL.includes('localhost') ||
      POSTGRES_URL.includes('127.0.0.1') ||
      POSTGRES_URL.includes('sslmode=disable');
    pgPool = new Pool({
      connectionString: POSTGRES_URL,
      max: 2,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 8000,
      ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
    });
  }
  return pgPool;
}

async function ensurePgSchema(): Promise<void> {
  if (!pgSchemaReady) {
    pgSchemaReady = (async () => {
      const pool = getPgPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS portfolio_state (
          key TEXT PRIMARY KEY,
          value JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS admin_users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          display_name TEXT NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('admin', 'editor')),
          salt TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          active BOOLEAN NOT NULL DEFAULT TRUE,
          password_version INTEGER NOT NULL DEFAULT 1,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS media_blobs (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          mime_type TEXT NOT NULL,
          media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
          data_base64 TEXT NOT NULL,
          uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })().catch((err) => {
      pgSchemaReady = null;
      throw err;
    });
  }
  await pgSchemaReady;
}

async function redisCommand<T = unknown>(args: string[]): Promise<T> {
  const res = await fetch(REDIS_REST_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${REDIS_REST_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Redis REST error (${res.status}): ${body.slice(0, 160)}`);
  }
  const json = (await res.json()) as { result?: T; error?: string };
  if (json.error) {
    throw new Error(`Redis error: ${json.error}`);
  }
  return json.result as T;
}

export async function pingStorage(): Promise<{ ok: boolean; error?: string }> {
  const info = getStorageInfo();
  try {
    if (info.kind === 'postgres') {
      await ensurePgSchema();
      await getPgPool().query('SELECT 1');
      return { ok: true };
    }
    if (info.kind === 'upstash-redis') {
      await redisCommand<string>(['PING']);
      return { ok: true };
    }
    ensureLocalDirs();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Storage connectivity check failed',
    };
  }
}

export async function readPortfolioRecord(): Promise<PortfolioData | null> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    const result = await getPgPool().query<{ value: PortfolioData }>(
      'SELECT value FROM portfolio_state WHERE key = $1 LIMIT 1',
      ['portfolio']
    );
    return result.rows[0]?.value ?? null;
  }
  if (info.kind === 'upstash-redis') {
    const raw = await redisCommand<string | null>(['GET', REDIS_KEYS.portfolio]);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PortfolioData;
    } catch {
      return null;
    }
  }
  ensureLocalDirs();
  if (!fs.existsSync(PORTFOLIO_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(PORTFOLIO_FILE, 'utf8')) as PortfolioData;
  } catch {
    return null;
  }
}

export async function writePortfolioRecord(data: PortfolioData): Promise<void> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    await getPgPool().query(
      `INSERT INTO portfolio_state (key, value, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (key)
       DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      ['portfolio', JSON.stringify(data)]
    );
    return;
  }
  if (info.kind === 'upstash-redis') {
    await redisCommand(['SET', REDIS_KEYS.portfolio, JSON.stringify(data)]);
    return;
  }
  writeJsonAtomic(PORTFOLIO_FILE, data);
}

export async function readClaimedAdminRecord(): Promise<StoredAdminAuth | null> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    const result = await getPgPool().query<{ value: StoredAdminAuth }>(
      'SELECT value FROM portfolio_state WHERE key = $1 LIMIT 1',
      ['admin_auth']
    );
    const val = result.rows[0]?.value;
    return val?.salt && val?.passwordHash ? val : null;
  }
  if (info.kind === 'upstash-redis') {
    const raw = await redisCommand<string | null>(['GET', REDIS_KEYS.adminAuth]);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as StoredAdminAuth;
      return parsed?.salt && parsed?.passwordHash ? parsed : null;
    } catch {
      return null;
    }
  }
  ensureLocalDirs();
  if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf8')) as StoredAdminAuth;
    return parsed?.salt && parsed?.passwordHash ? parsed : null;
  } catch {
    return null;
  }
}

export async function claimAdminRecordOnce(record: StoredAdminAuth): Promise<boolean> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    const result = await getPgPool().query(
      `INSERT INTO portfolio_state (key, value, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (key) DO NOTHING
       RETURNING key`,
      ['admin_auth', JSON.stringify(record)]
    );
    return (result.rowCount ?? 0) > 0;
  }
  if (info.kind === 'upstash-redis') {
    const res = await redisCommand<string | null>([
      'SET',
      REDIS_KEYS.adminAuth,
      JSON.stringify(record),
      'NX',
    ]);
    return res === 'OK';
  }
  ensureLocalDirs();
  try {
    fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
      flag: 'wx',
    });
    return true;
  } catch {
    return false;
  }
}

export async function updateClaimedAdminRecord(record: StoredAdminAuth): Promise<void> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    await getPgPool().query(
      `INSERT INTO portfolio_state (key, value, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (key)
       DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      ['admin_auth', JSON.stringify(record)]
    );
    return;
  }
  if (info.kind === 'upstash-redis') {
    await redisCommand(['SET', REDIS_KEYS.adminAuth, JSON.stringify(record)]);
    return;
  }
  writeJsonAtomic(ADMIN_AUTH_FILE, record, 0o600);
}

export async function readUsers(): Promise<StoredUserAccount[]> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    const result = await getPgPool().query<{
      id: string;
      username: string;
      display_name: string;
      role: 'admin' | 'editor';
      salt: string;
      password_hash: string;
      active: boolean;
      password_version: number;
      created_at: Date | string;
      updated_at: Date | string;
    }>('SELECT * FROM admin_users ORDER BY created_at ASC');
    return result.rows.map((r) => ({
      id: r.id,
      username: r.username,
      displayName: r.display_name,
      role: r.role,
      salt: r.salt,
      passwordHash: r.password_hash,
      active: Boolean(r.active),
      passwordVersion: Number(r.password_version) || 1,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    }));
  }
  if (info.kind === 'upstash-redis') {
    const raw = await redisCommand<string | null>(['GET', REDIS_KEYS.users]);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as StoredUserAccount[]) : [];
    } catch {
      return [];
    }
  }
  ensureLocalDirs();
  if (!fs.existsSync(USERS_FILE)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    return Array.isArray(parsed) ? (parsed as StoredUserAccount[]) : [];
  } catch {
    return [];
  }
}

export async function findUserByUsername(username: string): Promise<StoredUserAccount | null> {
  const normalized = username.trim().toLowerCase();
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    const result = await getPgPool().query<{
      id: string;
      username: string;
      display_name: string;
      role: 'admin' | 'editor';
      salt: string;
      password_hash: string;
      active: boolean;
      password_version: number;
      created_at: Date | string;
      updated_at: Date | string;
    }>('SELECT * FROM admin_users WHERE username = $1 LIMIT 1', [normalized]);
    const r = result.rows[0];
    if (!r) return null;
    return {
      id: r.id,
      username: r.username,
      displayName: r.display_name,
      role: r.role,
      salt: r.salt,
      passwordHash: r.password_hash,
      active: Boolean(r.active),
      passwordVersion: Number(r.password_version) || 1,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }
  const users = await readUsers();
  return users.find((u) => u.username.toLowerCase() === normalized) ?? null;
}

export async function findUserById(id: string): Promise<StoredUserAccount | null> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    const result = await getPgPool().query<{
      id: string;
      username: string;
      display_name: string;
      role: 'admin' | 'editor';
      salt: string;
      password_hash: string;
      active: boolean;
      password_version: number;
      created_at: Date | string;
      updated_at: Date | string;
    }>('SELECT * FROM admin_users WHERE id = $1 LIMIT 1', [id]);
    const r = result.rows[0];
    if (!r) return null;
    return {
      id: r.id,
      username: r.username,
      displayName: r.display_name,
      role: r.role,
      salt: r.salt,
      passwordHash: r.password_hash,
      active: Boolean(r.active),
      passwordVersion: Number(r.password_version) || 1,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }
  const users = await readUsers();
  return users.find((u) => u.id === id) ?? null;
}

export async function createUserRecord(user: StoredUserAccount): Promise<StoredUserAccount> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    await getPgPool().query(
      `INSERT INTO admin_users
        (id, username, display_name, role, salt, password_hash, active, password_version, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        user.id,
        user.username.toLowerCase(),
        user.displayName,
        user.role,
        user.salt,
        user.passwordHash,
        user.active,
        user.passwordVersion,
        user.createdAt,
        user.updatedAt,
      ]
    );
    return user;
  }
  const users = await readUsers();
  users.push(user);
  if (info.kind === 'upstash-redis') {
    await redisCommand(['SET', REDIS_KEYS.users, JSON.stringify(users)]);
  } else {
    writeJsonAtomic(USERS_FILE, users, 0o600);
  }
  return user;
}

export async function updateUserRecord(user: StoredUserAccount): Promise<StoredUserAccount> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    await getPgPool().query(
      `UPDATE admin_users
       SET display_name = $2,
           role = $3,
           salt = $4,
           password_hash = $5,
           active = $6,
           password_version = $7,
           updated_at = $8
       WHERE id = $1`,
      [
        user.id,
        user.displayName,
        user.role,
        user.salt,
        user.passwordHash,
        user.active,
        user.passwordVersion,
        user.updatedAt,
      ]
    );
    return user;
  }
  const users = await readUsers();
  const idx = users.findIndex((u) => u.id === user.id);
  if (idx >= 0) {
    users[idx] = user;
  } else {
    users.push(user);
  }
  if (info.kind === 'upstash-redis') {
    await redisCommand(['SET', REDIS_KEYS.users, JSON.stringify(users)]);
  } else {
    writeJsonAtomic(USERS_FILE, users, 0o600);
  }
  return user;
}

export async function deleteUserRecord(id: string): Promise<boolean> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    const res = await getPgPool().query('DELETE FROM admin_users WHERE id = $1', [id]);
    return (res.rowCount ?? 0) > 0;
  }
  const users = await readUsers();
  const next = users.filter((u) => u.id !== id);
  if (next.length === users.length) return false;
  if (info.kind === 'upstash-redis') {
    await redisCommand(['SET', REDIS_KEYS.users, JSON.stringify(next)]);
  } else {
    writeJsonAtomic(USERS_FILE, next, 0o600);
  }
  return true;
}

export async function saveMediaBlob(blob: StoredMediaBlob): Promise<void> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    await getPgPool().query(
      `INSERT INTO media_blobs (id, name, mime_type, media_type, data_base64, uploaded_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO NOTHING`,
      [blob.id, blob.name, blob.mimeType, blob.type, blob.dataBase64, blob.uploadedAt]
    );
    return;
  }
  if (info.kind === 'upstash-redis') {
    await redisCommand(['SET', `${REDIS_KEYS.mediaPrefix}${blob.id}`, JSON.stringify(blob)]);
    return;
  }
  throw new Error('saveMediaBlob called in file storage mode');
}

export async function readMediaBlob(id: string): Promise<StoredMediaBlob | null> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    const result = await getPgPool().query<{
      id: string;
      name: string;
      mime_type: string;
      media_type: 'image' | 'video';
      data_base64: string;
      uploaded_at: Date | string;
    }>('SELECT * FROM media_blobs WHERE id = $1 LIMIT 1', [id]);
    const r = result.rows[0];
    if (!r) return null;
    return {
      id: r.id,
      name: r.name,
      mimeType: r.mime_type,
      type: r.media_type,
      dataBase64: r.data_base64,
      uploadedAt: new Date(r.uploaded_at).toISOString(),
    };
  }
  if (info.kind === 'upstash-redis') {
    const raw = await redisCommand<string | null>(['GET', `${REDIS_KEYS.mediaPrefix}${id}`]);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as StoredMediaBlob;
    } catch {
      return null;
    }
  }
  return null;
}

export async function deleteMediaBlob(id: string): Promise<void> {
  const info = getStorageInfo();
  if (info.kind === 'postgres') {
    await ensurePgSchema();
    await getPgPool().query('DELETE FROM media_blobs WHERE id = $1', [id]);
    return;
  }
  if (info.kind === 'upstash-redis') {
    await redisCommand(['DEL', `${REDIS_KEYS.mediaPrefix}${id}`]);
  }
}

export function toPublicUser(user: StoredUserAccount): PublicUserAccount {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    active: user.active,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
