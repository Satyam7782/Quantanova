import { AUTH_BASE_URL, AUTH_REQUEST_TIMEOUT_MS, apiRequest, ensureCsrfCookie } from './apiClient';

let refreshRequestInFlight = null;

export function formatAuthError(err, fallback = 'Unable to complete authentication request.') {
  if (err?.isTimeout || err?.code === 'REQUEST_TIMEOUT' || err?.code === 'SERVER_STARTUP_TIMEOUT') {
    return err.message;
  }
  if (err?.name === 'TypeError') {
    return 'Network error while contacting the QuantaNova server. Please check your connection and try again.';
  }
  return err?.message || fallback;
}

export const authService = {
  register: (payload) =>
    apiRequest('/auth/register', {
      baseUrl: AUTH_BASE_URL,
      method: 'POST',
      skipAuthRetry: true,
      skipAuthHeader: true,
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
      body: JSON.stringify(payload),
    }),

  login: (payload) =>
    apiRequest('/auth/login', {
      baseUrl: AUTH_BASE_URL,
      method: 'POST',
      skipAuthRetry: true,
      skipAuthHeader: true,
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
      body: JSON.stringify(payload),
    }),

  refresh: async () => {
    // Share a single in-flight rotation request so React 18 StrictMode double-mounts
    // or simultaneous retries never replay an already-rotated refresh cookie.
    if (!refreshRequestInFlight) {
      refreshRequestInFlight = (async () => {
        await ensureCsrfCookie({ required: false, baseUrl: AUTH_BASE_URL });
        return apiRequest('/auth/refresh', {
          baseUrl: AUTH_BASE_URL,
          method: 'POST',
          skipAuthRetry: true,
          skipAuthHeader: true,
        });
      })().finally(() => {
        refreshRequestInFlight = null;
      });
    }
    return refreshRequestInFlight;
  },

  logout: async () => {
    await ensureCsrfCookie({ required: false, baseUrl: AUTH_BASE_URL });
    return apiRequest('/auth/logout', {
      baseUrl: AUTH_BASE_URL,
      method: 'POST',
      skipAuthRetry: true,
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
    });
  },

  me: () => apiRequest('/auth/me', { baseUrl: AUTH_BASE_URL }),

  changePassword: (payload) =>
    apiRequest('/auth/change-password', {
      baseUrl: AUTH_BASE_URL,
      method: 'POST',
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
      body: JSON.stringify(payload),
    }),

  requestPasswordRecovery: (payload) =>
    apiRequest('/auth/recovery-request', {
      baseUrl: AUTH_BASE_URL,
      method: 'POST',
      skipAuthRetry: true,
      skipAuthHeader: true,
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
      body: JSON.stringify(payload),
    }),

  resetPassword: (payload) =>
    apiRequest('/auth/reset-password', {
      baseUrl: AUTH_BASE_URL,
      method: 'POST',
      skipAuthRetry: true,
      skipAuthHeader: true,
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
      body: JSON.stringify(payload),
    }),
};
