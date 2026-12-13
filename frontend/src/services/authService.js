import { AUTH_REQUEST_TIMEOUT_MS, apiRequest, ensureCsrfCookie } from './apiClient';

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
      method: 'POST',
      skipAuthRetry: true,
      skipAuthHeader: true,
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
      body: JSON.stringify(payload),
    }),

  login: (payload) =>
    apiRequest('/auth/login', {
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
        await ensureCsrfCookie({ required: false });
        return apiRequest('/auth/refresh', {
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
    await ensureCsrfCookie({ required: false });
    return apiRequest('/auth/logout', {
      method: 'POST',
      skipAuthRetry: true,
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
    });
  },

  me: () => apiRequest('/auth/me'),

  changePassword: (payload) =>
    apiRequest('/auth/change-password', {
      method: 'POST',
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
      body: JSON.stringify(payload),
    }),

  requestPasswordRecovery: (payload) =>
    apiRequest('/auth/recovery-request', {
      method: 'POST',
      skipAuthRetry: true,
      skipAuthHeader: true,
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
      body: JSON.stringify(payload),
    }),

  resetPassword: (payload) =>
    apiRequest('/auth/reset-password', {
      method: 'POST',
      skipAuthRetry: true,
      skipAuthHeader: true,
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
      body: JSON.stringify(payload),
    }),
};
