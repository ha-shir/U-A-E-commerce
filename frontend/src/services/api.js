const envApiUrl = import.meta.env.VITE_API_URL;
const API_BASE =
  !import.meta.env.DEV && envApiUrl?.includes('localhost')
    ? '/api/v1'
    : envApiUrl || (import.meta.env.DEV ? 'http://localhost:5000/api/v1' : '/api/v1');

let inMemoryAccessToken = null;

export function setInMemoryAccessToken(token) {
  inMemoryAccessToken = token || null;
}

function getGuestId() {
  let id = localStorage.getItem('maison_etoffe_guest_id');
  if (!id) {
    id = 'guest_' + Math.random().toString(36).slice(2, 12);
    localStorage.setItem('maison_etoffe_guest_id', id);
  }
  return id;
}

function getCookie(name) {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

async function rawFetch(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'x-guest-id': getGuestId(),
    ...(options.headers || {}),
  };

  if (inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  const csrf = getCookie('csrfToken');
  if (csrf && options.method && !['GET', 'HEAD'].includes(options.method.toUpperCase())) {
    headers['x-csrf-token'] = csrf;
  }

  try {
    return await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new Error('Unable to connect to the server. Please make sure the backend service is running.');
  }
}

let refreshPromise = null;

async function tryRefreshToken() {
  if (!refreshPromise) {
    refreshPromise = rawFetch('/auth/refresh', { method: 'POST', body: JSON.stringify({}) })
      .then(async (res) => {
        if (!res.ok) return false;
        const json = await res.json().catch(() => ({}));
        if (json.data?.accessToken) {
          setInMemoryAccessToken(json.data.accessToken);
        }
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiRequest(path, options = {}) {
  let res = await rawFetch(path, options);

  if (res.status === 401 && !options._retry && !path.startsWith('/auth/')) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      res = await rawFetch(path, { ...options, _retry: true });
    }
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.message || 'API request failed');
    err.status = res.status;
    err.code = json.code;
    throw err;
  }
  return json.data;
}

const memoryCache = new Map();
const inflightRequests = new Map();
const CACHE_STORAGE_PREFIX = 'ua_api_cache:';

/**
 * Reads fresh cached API response from memory or sessionStorage.
 */
export function getCachedData(key, ttlMs = 120000) {
  const now = Date.now();
  const memEntry = memoryCache.get(key);
  if (memEntry && now - memEntry.ts < ttlMs) {
    return memEntry.data;
  }
  try {
    const raw = sessionStorage.getItem(CACHE_STORAGE_PREFIX + key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && now - parsed.ts < ttlMs) {
        memoryCache.set(key, parsed);
        return parsed.data;
      }
      sessionStorage.removeItem(CACHE_STORAGE_PREFIX + key);
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
  return null;
}

/**
 * Writes API response to memory and sessionStorage cache.
 */
export function setCachedData(key, data) {
  const entry = { ts: Date.now(), data };
  memoryCache.set(key, entry);
  try {
    sessionStorage.setItem(CACHE_STORAGE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetches GET endpoint with deduplication and TTL caching so Back navigation is instant.
 */
export async function cachedApiRequest(path, { ttlMs = 120000, force = false } = {}) {
  if (!force) {
    const cached = getCachedData(path, ttlMs);
    if (cached !== null) return cached;
  }

  if (inflightRequests.has(path)) {
    return inflightRequests.get(path);
  }

  const reqPromise = apiRequest(path)
    .then((data) => {
      setCachedData(path, data);
      return data;
    })
    .finally(() => {
      inflightRequests.delete(path);
    });

  inflightRequests.set(path, reqPromise);
  return reqPromise;
}

export function invalidateApiCache(prefix = '') {
  for (const key of memoryCache.keys()) {
    if (!prefix || key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(CACHE_STORAGE_PREFIX + prefix)) {
        sessionStorage.removeItem(k);
      }
    }
  } catch {
    // Ignore storage errors
  }
}
