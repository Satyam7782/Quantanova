import { hasControlCharacters, sanitizeSafeHref } from '../utils/urlSecurity';
import {
  COLD_START_RETRY_MAX_WAIT_MS,
  READINESS_ATTEMPT_TIMEOUT_MS,
  READINESS_POLL_INTERVAL_MS,
  acquireColdStartWake,
  getBackendReadinessSnapshot,
} from './backendReadiness';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
export const AUTH_BASE_URL = import.meta.env.VITE_AUTH_BASE_URL || '/api/v1';

export const DEFAULT_REQUEST_TIMEOUT_MS = 20000;
export const AUTH_REQUEST_TIMEOUT_MS = 120000;
export const CSRF_INIT_TIMEOUT_MS = 15000;

const UNSAFE_COLD_START_RETRY_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/logout',
  '/auth/refresh',
  '/auth/change-password',
  '/auth/recovery-request',
  '/auth/reset-password',
]);

let tokenAccessor = () => null;
let refreshHandler = null;
let refreshInFlight = null;
let csrfTokenCache = null;
const inFlightSafeReads = new Map();

export function resetInFlightSafeReads() {
  inFlightSafeReads.clear();
}

export function isColdStartRecoverableError(err) {
  if (!err || err.name === 'AbortError') return false;
  if (err.status === 502 || err.status === 503 || err.status === 504) return true;
  if (
    err.isTimeout ||
    err.code === 'REQUEST_TIMEOUT' ||
    err.code === 'BAD_GATEWAY' ||
    err.code === 'GATEWAY_TIMEOUT'
  ) {
    return true;
  }
  if (err.name === 'TypeError') {
    if (err.code === 'ERR_INVALID_URL' || /invalid url|failed to parse url/i.test(String(err.message || ''))) {
      return false;
    }
    return true;
  }
  return false;
}

function isSafeIdempotentReadMethod(method) {
  return method === 'GET' || method === 'HEAD';
}

function isUnsafeRetryPath(path) {
  const cleanPath = String(path || '').split('?')[0];
  return UNSAFE_COLD_START_RETRY_PATHS.has(cleanPath);
}

function resolveApiOrigin(baseUrl) {
  if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) return '';
  try {
    return new URL(baseUrl).origin;
  } catch {
    return '';
  }
}

export function resolveMediaUrl(url, baseUrl = API_BASE_URL) {
  const safeUrl = sanitizeSafeHref(url, { allowRelative: true });
  if (!safeUrl) return '';
  if (/^https?:\/\//i.test(safeUrl)) {
    return safeUrl;
  }
  const apiOrigin = resolveApiOrigin(baseUrl);
  if (apiOrigin && safeUrl.startsWith('/api/')) {
    return `${apiOrigin}${safeUrl}`;
  }
  return safeUrl;
}

function resolveBrowserOrigin() {
  return typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'http://localhost';
}

export function resolveAuthorizedDownloadTarget(path, baseUrl = API_BASE_URL) {
  if (!path || typeof path !== 'string' || hasControlCharacters(path) || !path.trim()) {
    const error = new Error('Download URL is missing.');
    error.code = 'INVALID_DOWNLOAD_URL';
    throw error;
  }
  const trimmed = path.trim();
  if (trimmed.includes('\\')) {
    const error = new Error('Unsupported download protocol.');
    error.code = 'INVALID_DOWNLOAD_URL';
    throw error;
  }
  const normalizedInput = trimmed.startsWith('api/') ? `/${trimmed}` : trimmed;

  let targetUrl;
  if (/^https?:\/\//i.test(normalizedInput) || normalizedInput.startsWith('//')) {
    targetUrl = normalizedInput;
  } else if (normalizedInput.startsWith('/api/')) {
    targetUrl = resolveMediaUrl(normalizedInput, baseUrl);
  } else if (/^[a-z][a-z0-9+.-]*:/i.test(normalizedInput)) {
    const error = new Error('Unsupported download protocol.');
    error.code = 'INVALID_DOWNLOAD_URL';
    throw error;
  } else {
    const base = (baseUrl || '/api/v1').replace(/\/+$/, '');
    const rel = normalizedInput.startsWith('/') ? normalizedInput : `/${normalizedInput}`;
    targetUrl = `${base}${rel}`;
  }
  if (!targetUrl) {
    const error = new Error('Unsupported download protocol.');
    error.code = 'INVALID_DOWNLOAD_URL';
    throw error;
  }

  const browserOrigin = resolveBrowserOrigin();
  const parsedTarget = new URL(targetUrl, browserOrigin);
  if (parsedTarget.protocol !== 'http:' && parsedTarget.protocol !== 'https:') {
    const error = new Error('Unsupported download protocol.');
    error.code = 'INVALID_DOWNLOAD_URL';
    throw error;
  }
  const parsedApiBase = new URL(baseUrl || '/api/v1', browserOrigin);
  const isApiOrigin = parsedTarget.origin === parsedApiBase.origin;

  return {
    targetUrl,
    isApiOrigin,
  };
}

export function configureAuthTransport({ getToken, onRefresh }) {
  tokenAccessor = getToken || (() => null);
  refreshHandler = onRefresh || null;
}

export function resetCsrfTokenCache() {
  csrfTokenCache = null;
}

function getCookie(name) {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=')[1]) : null;
}

function createAbortWithTimeout(timeoutMs, externalSignal) {
  const controller = new AbortController();
  let timedOut = false;
  let timeoutId = null;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  if (timeoutMs > 0) {
    timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
  }

  return {
    signal: controller.signal,
    hasTimedOut: () => timedOut,
    cleanup: () => {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    },
  };
}

export async function ensureCsrfCookie(options = {}) {
  const {
    required = false,
    timeoutMs = CSRF_INIT_TIMEOUT_MS,
    signal: externalSignal,
    baseUrl = AUTH_BASE_URL,
  } = options;
  const cookieToken = getCookie('XSRF-TOKEN');
  if (cookieToken) {
    csrfTokenCache = cookieToken;
    return cookieToken;
  }

  const abortGuard = createAbortWithTimeout(timeoutMs, externalSignal);
  let response = null;
  let fetchError = null;
  try {
    response = await fetch(`${baseUrl}/auth/csrf`, {
      credentials: 'include',
      signal: abortGuard.signal,
    });
  } catch (err) {
    fetchError = err;
  } finally {
    abortGuard.cleanup();
  }

  if (fetchError) {
    if (required) {
      const error = new Error(
        abortGuard.hasTimedOut()
          ? 'Timed out initializing security token. Please try again.'
          : 'Unable to initialize security token with the server. Please check your connection and retry.',
      );
      error.code = abortGuard.hasTimedOut() ? 'CSRF_TIMEOUT' : 'CSRF_INIT_FAILED';
      throw error;
    }
    return csrfTokenCache;
  }

  if (!response?.ok) {
    if (required) {
      const error = new Error('Unable to initialize security token. Please try again.');
      error.status = response?.status;
      error.code = 'CSRF_INIT_FAILED';
      throw error;
    }
    return csrfTokenCache;
  }

  const payload = await response.json().catch(() => null);
  if (payload?.data?.token) {
    csrfTokenCache = payload.data.token;
  }
  return getCookie('XSRF-TOKEN') || csrfTokenCache;
}

async function executeSingleApiAttempt(path, options = {}) {
  const {
    baseUrl = API_BASE_URL,
    skipAuthRetry = false,
    skipAuthHeader = false,
    timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    signal: externalSignal,
    headers = {},
    // Strip recovery-control options before forwarding to fetch()
    skipColdStartRetry: _skipColdStartRetry,
    coldStartMaxWaitMs: _coldStartMaxWaitMs,
    coldStartPollIntervalMs: _coldStartPollIntervalMs,
    coldStartAttemptTimeoutMs: _coldStartAttemptTimeoutMs,
    dedupe: _dedupe,
    ...rest
  } = options;
  const method = (rest.method || 'GET').toUpperCase();

  const requestHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (!skipAuthHeader) {
    const token = tokenAccessor();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const xsrf = getCookie('XSRF-TOKEN') || csrfTokenCache;
    if (xsrf) {
      requestHeaders['X-XSRF-TOKEN'] = xsrf;
    }
  }

  const abortGuard = createAbortWithTimeout(timeoutMs, externalSignal);
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      credentials: 'include',
      ...rest,
      method,
      headers: requestHeaders,
      signal: abortGuard.signal,
    });
  } catch (err) {
    if (abortGuard.hasTimedOut()) {
      const timeoutError = new Error('Request timed out while waiting for the server. Please try again.');
      timeoutError.code = 'REQUEST_TIMEOUT';
      timeoutError.isTimeout = true;
      throw timeoutError;
    }
    throw err;
  } finally {
    abortGuard.cleanup();
  }

  if (response.status === 401 && !skipAuthRetry && refreshHandler) {
    if (!refreshInFlight) {
      refreshInFlight = refreshHandler().finally(() => {
        refreshInFlight = null;
      });
    }
    const refreshedToken = await refreshInFlight;
    if (refreshedToken) {
      return executeSingleApiAttempt(path, { ...options, skipAuthRetry: true });
    }
  }

  const contentType = response.headers?.get?.('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    const error = new Error(payload?.message || 'Request failed');
    error.status = response.status;
    error.code = payload?.code || 'REQUEST_ERROR';
    error.fieldErrors = payload?.fieldErrors || null;
    error.correlationId = payload?.correlationId || null;
    throw error;
  }

  return payload;
}

function awaitWithCallerSignal(sharedPromise, externalSignal, onCancel) {
  if (!externalSignal) {
    return sharedPromise;
  }
  if (externalSignal.aborted) {
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    onCancel?.();
    return Promise.reject(abortErr);
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      onCancel?.();
      reject(abortErr);
    };
    externalSignal.addEventListener('abort', onAbort, { once: true });
    sharedPromise.then(
      (val) => {
        externalSignal.removeEventListener('abort', onAbort);
        resolve(val);
      },
      (err) => {
        externalSignal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

export async function apiRequest(path, options = {}) {
  const {
    baseUrl = API_BASE_URL,
    skipAuthHeader = false,
    skipColdStartRetry = false,
    timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    signal: externalSignal,
    coldStartMaxWaitMs,
    coldStartPollIntervalMs = READINESS_POLL_INTERVAL_MS,
    coldStartAttemptTimeoutMs = READINESS_ATTEMPT_TIMEOUT_MS,
    dedupe = true,
    ...rest
  } = options;
  const method = (rest.method || 'GET').toUpperCase();

  const canSafeRead = isSafeIdempotentReadMethod(method) && !rest.body;
  const canColdStartRetry =
    canSafeRead &&
    !skipColdStartRetry &&
    !isUnsafeRetryPath(path) &&
    !(options.timeoutMs !== undefined && options.timeoutMs < 1000 && coldStartMaxWaitMs === undefined);

  if (!canSafeRead || dedupe === false) {
    return executeSingleApiAttempt(path, options);
  }

  const hasToken = !skipAuthHeader && Boolean(tokenAccessor());
  const readKey = `${method}:${baseUrl}${path}:${hasToken ? 'auth' : 'anon'}`;

  let entry = inFlightSafeReads.get(readKey);
  if (!entry) {
    const sharedController = new AbortController();
    const maxWaitMs = coldStartMaxWaitMs ?? COLD_START_RETRY_MAX_WAIT_MS;
    const sharedPromise = (async () => {
      const startedAt = Date.now();
      const attemptOptions = {
        ...options,
        baseUrl,
        skipAuthHeader,
        timeoutMs,
        signal: sharedController.signal,
      };

      if (canColdStartRetry && getBackendReadinessSnapshot().status === 'waking') {
        await acquireColdStartWake({
          signal: sharedController.signal,
          maxWaitMs,
          attemptTimeoutMs: coldStartAttemptTimeoutMs,
          pollIntervalMs: coldStartPollIntervalMs,
          wakeupThresholdMs: 50,
        });
        return executeSingleApiAttempt(path, attemptOptions);
      }

      try {
        return await executeSingleApiAttempt(path, attemptOptions);
      } catch (err) {
        if (!canColdStartRetry || !isColdStartRecoverableError(err) || sharedController.signal.aborted) {
          throw err;
        }
        const remainingWaitMs = maxWaitMs - (Date.now() - startedAt);
        if (remainingWaitMs <= 0) {
          throw err;
        }
        await acquireColdStartWake({
          signal: sharedController.signal,
          maxWaitMs: remainingWaitMs,
          attemptTimeoutMs: Math.min(coldStartAttemptTimeoutMs, remainingWaitMs),
          pollIntervalMs: Math.min(coldStartPollIntervalMs, remainingWaitMs),
          wakeupThresholdMs: 50,
        });
        return executeSingleApiAttempt(path, attemptOptions);
      }
    })().finally(() => {
      if (inFlightSafeReads.get(readKey) === entry) {
        inFlightSafeReads.delete(readKey);
      }
    });

    entry = {
      waiters: 0,
      controller: sharedController,
      promise: sharedPromise,
    };
    inFlightSafeReads.set(readKey, entry);
  }

  entry.waiters += 1;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    entry.waiters = Math.max(0, entry.waiters - 1);
    if (entry.waiters === 0 && inFlightSafeReads.get(readKey) === entry) {
      entry.controller.abort();
    }
  };

  try {
    return await awaitWithCallerSignal(entry.promise, externalSignal, release);
  } finally {
    release();
  }
}

export async function uploadMultipartFile(folder, file, options = {}) {
  const { onProgress } = options;
  const uploadUrl = `${API_BASE_URL}/uploads/${encodeURIComponent(folder)}`;
  const useXhrProgress =
    typeof XMLHttpRequest !== 'undefined' &&
    !(typeof globalThis.fetch === 'function' && 'mock' in globalThis.fetch);

  const performXhrUpload = () =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append('file', file);

      xhr.open('POST', uploadUrl, true);
      xhr.withCredentials = true;
      xhr.timeout = 0;

      const token = tokenAccessor();
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }

      xhr.upload.addEventListener('progress', (evt) => {
        if (evt.lengthComputable && evt.total > 0) {
          onProgress?.(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
        }
      });

      xhr.addEventListener('load', () => {
        let payload = null;
        try {
          payload = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch {
          payload = null;
        }
        resolve({ status: xhr.status, ok: xhr.status >= 200 && xhr.status < 300, payload });
      });

      xhr.addEventListener('abort', () => {
        const error = new Error('File upload was cancelled or interrupted.');
        error.code = 'UPLOAD_ABORTED';
        reject(error);
      });

      xhr.addEventListener('error', () => {
        const error = new Error('Upload connection interrupted. Ensure the server is running and the file is within size limits.');
        error.code = 'UPLOAD_NETWORK_ERROR';
        reject(error);
      });

      xhr.send(formData);
    });

  const performFetchUpload = async () => {
    const formData = new FormData();
    formData.append('file', file);
    const token = tokenAccessor();
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    try {
      const response = await fetch(uploadUrl, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: formData,
      });
      const payload = await response.json().catch(() => null);
      if (response.ok) {
        onProgress?.(100);
      }
      return { status: response.status, ok: response.ok, payload };
    } catch {
      const error = new Error('Upload connection interrupted. Ensure the backend is running and the file is within size limits.');
      error.code = 'UPLOAD_NETWORK_ERROR';
      throw error;
    }
  };

  const executeAttempt = () => (useXhrProgress ? performXhrUpload() : performFetchUpload());

  let result = await executeAttempt();
  if (result.status === 401 && refreshHandler) {
    if (!refreshInFlight) {
      refreshInFlight = refreshHandler().finally(() => {
        refreshInFlight = null;
      });
    }
    const refreshed = await refreshInFlight;
    if (refreshed) {
      onProgress?.(0);
      result = await executeAttempt();
    }
  }

  if (!result.ok) {
    const error = new Error(result.payload?.message || 'File upload failed');
    error.status = result.status;
    error.code = result.payload?.code || 'UPLOAD_ERROR';
    throw error;
  }
  return result.payload;
}

export async function downloadAuthorizedFile(path, fallbackFilename, options = {}) {
  const { baseUrl = API_BASE_URL } = options;
  const { targetUrl, isApiOrigin } = resolveAuthorizedDownloadTarget(path, baseUrl);

  const executeAttempt = () => {
    const headers = {};
    if (isApiOrigin) {
      const token = tokenAccessor();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }
    return fetch(targetUrl, {
      method: 'GET',
      credentials: isApiOrigin ? 'include' : 'omit',
      headers,
    });
  };

  let response = await executeAttempt();
  if (response.status === 401 && isApiOrigin && refreshHandler) {
    if (!refreshInFlight) {
      refreshInFlight = refreshHandler().finally(() => {
        refreshInFlight = null;
      });
    }
    const refreshedToken = await refreshInFlight;
    if (refreshedToken) {
      response = await executeAttempt();
    }
  }

  if (!response.ok) {
    const contentType = response.headers?.get?.('content-type') || '';
    const payload = contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : null;
    const error = new Error(payload?.message || 'Download failed');
    error.status = response.status;
    error.code = payload?.code || 'DOWNLOAD_ERROR';
    throw error;
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fallbackFilename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
