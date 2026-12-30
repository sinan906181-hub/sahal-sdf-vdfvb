const RAW_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export function apiUrl(path: string): string {
  if (!path.startsWith('/')) {
    return `${RAW_BASE}/${path}`;
  }
  return `${RAW_BASE}${path}`;
}

export async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export interface ApiUser {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'editor';
  isEnvAdmin?: boolean;
}

export interface ManagedUser {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'editor';
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BackendHealth {
  ok: boolean;
  storage: 'postgres' | 'upstash-redis' | 'file' | 'ephemeral';
  storageLabel: string;
  persistent: boolean;
  error?: string;
}
