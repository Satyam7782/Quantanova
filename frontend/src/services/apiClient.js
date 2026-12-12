const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

let tokenAccessor = () => null;
let refreshHandler = null;
let refreshInFlight = null;
let csrfTokenCache = null;

function resolveApiOrigin(baseUrl) {
  if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) return '';
  try {
    return new URL(baseUrl).origin;
  } catch {
    return '';
  }
}

export function resolveMediaUrl(url) {
  if (!url || typeof url !== 'string') return url;
  if (/^https?:\/\//i.test(url) || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  const apiOrigin = resolveApiOrigin(API_BASE_URL);
  if (apiOrigin && url.startsWith('/api/')) {
    return `${apiOrigin}${url}`;
  }
  return url;
}

export function configureAuthTransport({ getToken, onRefresh }) {
  tokenAccessor = getToken || (() => null);
  refreshHandler = onRefresh || null;
}

function getCookie(name) {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=')[1]) : null;
}

export async function ensureCsrfCookie() {
  const cookieToken = getCookie('XSRF-TOKEN');
  if (cookieToken) {
    csrfTokenCache = cookieToken;
    return cookieToken;
  }
  const response = await fetch(`${API_BASE_URL}/auth/csrf`, { credentials: 'include' }).catch(() => null);
  if (response?.ok) {
    const payload = await response.json().catch(() => null);
    if (payload?.data?.token) {
      csrfTokenCache = payload.data.token;
    }
  }
  return getCookie('XSRF-TOKEN') || csrfTokenCache;
}

const DEFAULT_REQUEST_TIMEOUT_MS = 20000;

export async function apiRequest(path, options = {}) {
  const {
    skipAuthRetry = false,
    skipAuthHeader = false,
    timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    signal: externalSignal,
    headers = {},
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

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      credentials: 'include',
      ...rest,
      method,
      headers: requestHeaders,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      const timeoutError = new Error('Request timed out while waiting for the server. Please try again.');
      timeoutError.code = 'REQUEST_TIMEOUT';
      timeoutError.isTimeout = true;
      throw timeoutError;
    }
    throw err;
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }

  if (response.status === 401 && !skipAuthRetry && refreshHandler) {
    if (!refreshInFlight) {
      refreshInFlight = refreshHandler().finally(() => {
        refreshInFlight = null;
      });
    }
    const refreshedToken = await refreshInFlight;
    if (refreshedToken) {
      return apiRequest(path, { ...options, skipAuthRetry: true });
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

export async function downloadAuthorizedFile(path, fallbackFilename) {
  const token = tokenAccessor();
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'GET',
    credentials: 'include',
    headers,
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const error = new Error(payload?.message || 'Download failed');
    error.status = response.status;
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
