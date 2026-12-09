import { apiRequest, ensureCsrfCookie } from './apiClient';

export const authService = {
  register: (payload) =>
    apiRequest('/auth/register', {
      method: 'POST',
      skipAuthRetry: true,
      skipAuthHeader: true,
      body: JSON.stringify(payload),
    }),

  login: (payload) =>
    apiRequest('/auth/login', {
      method: 'POST',
      skipAuthRetry: true,
      skipAuthHeader: true,
      body: JSON.stringify(payload),
    }),

  refresh: async () => {
    await ensureCsrfCookie();
    return apiRequest('/auth/refresh', {
      method: 'POST',
      skipAuthRetry: true,
      skipAuthHeader: true,
    });
  },

  logout: async () => {
    await ensureCsrfCookie();
    return apiRequest('/auth/logout', {
      method: 'POST',
      skipAuthRetry: true,
    });
  },

  me: () => apiRequest('/auth/me'),

  changePassword: (payload) =>
    apiRequest('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  requestPasswordRecovery: (payload) =>
    apiRequest('/auth/recovery-request', {
      method: 'POST',
      skipAuthRetry: true,
      skipAuthHeader: true,
      body: JSON.stringify(payload),
    }),

  resetPassword: (payload) =>
    apiRequest('/auth/reset-password', {
      method: 'POST',
      skipAuthRetry: true,
      skipAuthHeader: true,
      body: JSON.stringify(payload),
    }),
};
