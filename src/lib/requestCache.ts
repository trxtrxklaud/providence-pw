import { AxiosError, type AxiosRequestConfig, type AxiosResponse } from 'axios';
import {
  getCachedSnapshot,
  getCurrentAuthScope,
  setCachedSnapshot,
} from './offlineStorage';
import {
  isBrowserOnline,
  isNetworkOfflineError,
  notifyLastSyncUpdated,
} from './networkState';

type CacheRule = {
  prefix: string;
  ttlMs: number;
  persistOffline: boolean;
};

const CACHE_RULES: CacheRule[] = [
  { prefix: '/user', ttlMs: 60_000, persistOffline: true },
  { prefix: '/mobile/parent/home-summary', ttlMs: 12_000, persistOffline: true },
  { prefix: '/mobile/parent/children', ttlMs: 25_000, persistOffline: true },
  { prefix: '/mobile/parent/messages', ttlMs: 8_000, persistOffline: true },
  { prefix: '/mobile/parent/', ttlMs: 15_000, persistOffline: true },
  { prefix: '/mobile/teacher/sections', ttlMs: 20_000, persistOffline: true },
  { prefix: '/mobile/teacher/messages', ttlMs: 8_000, persistOffline: true },
  { prefix: '/mobile/teacher/', ttlMs: 12_000, persistOffline: true },
  { prefix: '/mobile/admin/stats', ttlMs: 20_000, persistOffline: true },
  { prefix: '/mobile/admin/academic-years', ttlMs: 60_000, persistOffline: true },
  { prefix: '/mobile/admin/levels', ttlMs: 60_000, persistOffline: true },
  { prefix: '/mobile/admin/sections', ttlMs: 25_000, persistOffline: true },
  { prefix: '/mobile/admin/messages', ttlMs: 8_000, persistOffline: true },
  { prefix: '/mobile/admin/activity-logs', ttlMs: 8_000, persistOffline: true },
  { prefix: '/mobile/admin/', ttlMs: 15_000, persistOffline: true },
  { prefix: '/timetables', ttlMs: 25_000, persistOffline: true },
  { prefix: '/mock-exams', ttlMs: 20_000, persistOffline: true },
  { prefix: '/teacher-sections', ttlMs: 30_000, persistOffline: true },
  { prefix: '/mobile/staff/', ttlMs: 20_000, persistOffline: true },
];

const NEVER_CACHE_PREFIXES = ['/sanctum/', '/auth/', '/logout', '/health'];
const DEFAULT_TTL_MS = 10_000;

type MemoryEntry = {
  scope: string;
  data: unknown;
  cachedAt: number;
};

const memoryCache = new Map<string, MemoryEntry>();
const inflightRequests = new Map<string, Promise<AxiosResponse<any>>>();

function stableSerializeParams(params: unknown): string {
  if (!params || typeof params !== 'object') return '';
  if (params instanceof URLSearchParams) {
    const entries = Array.from(params.entries()).sort(([a], [b]) => a.localeCompare(b));
    return entries.map(([k, v]) => `${k}=${v}`).join('&');
  }
  const obj = params as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined && obj[k] !== null && obj[k] !== '')
    .sort();
  return keys.map((k) => `${k}=${String(obj[k])}`).join('&');
}

export function normalizeEndpointPath(url: string): string {
  const clean = url.split('?')[0] || '';
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    try {
      const parsed = new URL(clean);
      return parsed.pathname.replace(/^\/api(?=\/|$)/, '') || '/';
    } catch {
      return clean;
    }
  }
  return clean.startsWith('/') ? clean : `/${clean}`;
}

export function buildRequestCacheKey(url: string, config?: AxiosRequestConfig): string {
  const path = normalizeEndpointPath(url);
  const rawQuery = url.includes('?') ? url.split('?')[1] : '';
  const paramsStr = stableSerializeParams(config?.params);
  const qs = [rawQuery, paramsStr].filter(Boolean).join('&');
  return qs ? `GET:${path}?${qs}` : `GET:${path}`;
}

function resolveRule(path: string, config?: AxiosRequestConfig): {
  cacheable: boolean;
  ttlMs: number;
  persistOffline: boolean;
} {
  if (
    config?.responseType === 'blob' ||
    config?.responseType === 'arraybuffer' ||
    config?.responseType === 'document'
  ) {
    return { cacheable: false, ttlMs: 0, persistOffline: false };
  }
  if (NEVER_CACHE_PREFIXES.some((p) => path.startsWith(p))) {
    return { cacheable: false, ttlMs: 0, persistOffline: false };
  }
  const matched = CACHE_RULES.find((r) => path.startsWith(r.prefix));
  if (matched) {
    return {
      cacheable: true,
      ttlMs: matched.ttlMs,
      persistOffline: matched.persistOffline,
    };
  }
  return { cacheable: true, ttlMs: DEFAULT_TTL_MS, persistOffline: true };
}

export type CachedGetOptions = {
  forceRefresh?: boolean;
  ttlMs?: number;
};

export function isRequestCanceledError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; name?: string; __CANCEL__?: boolean };
  return (
    err.code === 'ERR_CANCELED' ||
    err.name === 'CanceledError' ||
    err.name === 'AbortError' ||
    err.__CANCEL__ === true
  );
}

export async function executeDedupedGet<T = unknown>(
  rawGet: (url: string, config?: AxiosRequestConfig) => Promise<AxiosResponse<T>>,
  url: string,
  config?: AxiosRequestConfig,
  options?: CachedGetOptions
): Promise<AxiosResponse<T>> {
  if (config?.signal?.aborted) {
    return Promise.reject(new AxiosError('canceled', 'ERR_CANCELED', config as any));
  }

  const path = normalizeEndpointPath(url);
  const rule = resolveRule(path, config);

  if (!rule.cacheable) {
    return rawGet(url, config);
  }

  const scope = getCurrentAuthScope() ?? 'anon';
  const cacheKey = buildRequestCacheKey(url, config);
  const scopedKey = `${scope}::${cacheKey}`;
  const ttlMs = options?.ttlMs ?? rule.ttlMs;
  const forceRefresh = options?.forceRefresh === true;

  // 1. Offline short-circuit: serve persistent IndexedDB (or memory) snapshot cleanly without doomed XHRs
  if (!isBrowserOnline()) {
    const snap = await getCachedSnapshot<T>(cacheKey);
    if (config?.signal?.aborted) {
      return Promise.reject(new AxiosError('canceled', 'ERR_CANCELED', config as any));
    }
    if (snap) {
      memoryCache.set(scopedKey, {
        scope,
        data: snap.data,
        cachedAt: snap.fetchedAt,
      });
      notifyLastSyncUpdated(snap.fetchedAt, true);
      return {
        data: snap.data,
        status: 200,
        statusText: 'OK (Offline Snapshot)',
        headers: { 'x-offline-snapshot': '1', 'x-cached-at': String(snap.fetchedAt) },
        config: (config || {}) as any,
      };
    }
    const mem = memoryCache.get(scopedKey);
    if (mem && mem.scope === scope) {
      notifyLastSyncUpdated(mem.cachedAt, true);
      return {
        data: mem.data as T,
        status: 200,
        statusText: 'OK (Offline Memory Cache)',
        headers: { 'x-offline-snapshot': '1', 'x-cached-at': String(mem.cachedAt) },
        config: (config || {}) as any,
      };
    }
    // No offline snapshot exists -> fail fast without firing a browser network request offline
    return Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK', config as any));
  }

  // 2. Short in-memory fresh cache (avoids duplicate route-mount refetches)
  if (!forceRefresh) {
    const mem = memoryCache.get(scopedKey);
    if (mem && mem.scope === scope && Date.now() - mem.cachedAt < ttlMs) {
      return {
        data: mem.data as T,
        status: 200,
        statusText: 'OK (Memory Cache)',
        headers: { 'x-memory-cache': '1', 'x-cached-at': String(mem.cachedAt) },
        config: (config || {}) as any,
      };
    }
  }

  // 3. In-flight deduplication (simultaneous mounts share one HTTP request unless caller supplied AbortSignal)
  const hasSignal = Boolean(config?.signal);
  const inflightKey = forceRefresh ? `${scopedKey}::force` : scopedKey;
  if (!hasSignal) {
    const existing = inflightRequests.get(inflightKey);
    if (existing) {
      return existing as Promise<AxiosResponse<T>>;
    }
  }

  const promise = (async () => {
    try {
      const response = await rawGet(url, config);
      const now = Date.now();
      memoryCache.set(scopedKey, {
        scope,
        data: response.data,
        cachedAt: now,
      });
      if (rule.persistOffline && scope !== 'anon') {
        void setCachedSnapshot(cacheKey, response.data, scope);
      }
      notifyLastSyncUpdated(now, false);
      return response;
    } catch (error) {
      if (isRequestCanceledError(error) || config?.signal?.aborted) {
        throw error;
      }
      if (isNetworkOfflineError(error) && scope !== 'anon') {
        const snap = await getCachedSnapshot<T>(cacheKey);
        if (config?.signal?.aborted) {
          throw error;
        }
        if (snap) {
          notifyLastSyncUpdated(snap.fetchedAt, true);
          return {
            data: snap.data,
            status: 200,
            statusText: 'OK (Offline Fallback)',
            headers: { 'x-offline-snapshot': '1', 'x-cached-at': String(snap.fetchedAt) },
            config: (config || {}) as any,
          };
        }
      }
      throw error;
    } finally {
      if (!hasSignal) {
        inflightRequests.delete(inflightKey);
      }
    }
  })();

  if (!hasSignal) {
    inflightRequests.set(inflightKey, promise);
  }
  return promise;
}

export function clearMemoryCache(): void {
  memoryCache.clear();
  inflightRequests.clear();
}

export function invalidateMemoryPrefix(prefix: string): void {
  for (const key of memoryCache.keys()) {
    if (key.includes(prefix)) {
      memoryCache.delete(key);
    }
  }
}

export function invalidateCacheForMutation(url: string): void {
  const path = normalizeEndpointPath(url);
  if (path.startsWith('/mobile/teacher')) {
    invalidateMemoryPrefix('/mobile/teacher');
  } else if (path.startsWith('/mobile/parent')) {
    invalidateMemoryPrefix('/mobile/parent');
  } else if (path.startsWith('/mobile/admin')) {
    invalidateMemoryPrefix('/mobile/admin');
  } else if (path.startsWith('/timetables')) {
    invalidateMemoryPrefix('/timetables');
  } else if (path.startsWith('/mock-exams')) {
    invalidateMemoryPrefix('/mock-exams');
  } else if (path.startsWith('/teacher-sections')) {
    invalidateMemoryPrefix('/teacher-sections');
    invalidateMemoryPrefix('/mobile/admin/sections');
    invalidateMemoryPrefix('/mobile/teacher/sections');
  } else {
    memoryCache.clear();
  }
}
