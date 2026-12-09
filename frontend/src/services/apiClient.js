const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

let tokenAccessor = () => null;
let refreshHandler = null;
let refreshInFlight = null;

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
  if (!getCookie('XSRF-TOKEN')) {
    await fetch(`${API_BASE_URL}/auth/csrf`, { credentials: 'include' }).catch(() => null);
  }
  return getCookie('XSRF-TOKEN');
}

export async function apiRequest(path, options = {}) {
  const { skipAuthRetry = false, skipAuthHeader = false, headers = {}, ...rest } = options;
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
    const xsrf = getCookie('XSRF-TOKEN');
    if (xsrf) {
      requestHeaders['X-XSRF-TOKEN'] = xsrf;
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    ...rest,
    method,
    headers: requestHeaders,
  });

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

export async function uploadMultipartFile(folder, file) {
  const formData = new FormData();
  formData.append('file', file);

  const performUpload = async () => {
    const token = tokenAccessor();
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return fetch(`${API_BASE_URL}/uploads/${encodeURIComponent(folder)}`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: formData,
    });
  };

  let response = await performUpload();
  if (response.status === 401 && refreshHandler) {
    const refreshed = await refreshHandler();
    if (refreshed) {
      response = await performUpload();
    }
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(payload?.message || 'File upload failed');
    error.status = response.status;
    error.code = payload?.code || 'UPLOAD_ERROR';
    throw error;
  }
  return payload;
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
