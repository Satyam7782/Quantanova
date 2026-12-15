import { apiRequest, uploadMultipartFile } from './apiClient';

export const studentService = {
  getProfile: () => apiRequest('/users/me'),
  updateProfile: (payload) =>
    apiRequest('/users/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  uploadAvatar: (file, options) => uploadMultipartFile('avatars', file, options),

  getMyApplications: () => apiRequest('/membership-applications/me'),
  submitApplication: (payload) =>
    apiRequest('/membership-applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMyMembership: () => apiRequest('/members/me'),

  getEvents: (params = {}) => {
    const qs = new URLSearchParams({ size: '50' });
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return apiRequest(`/events?${qs.toString()}`);
  },
  getMyRegistrations: () => apiRequest('/event-registrations/me'),
  registerIndividual: (eventId) =>
    apiRequest(`/event-registrations/individual/${eventId}`, {
      method: 'POST',
    }),
  cancelRegistration: (registrationId) =>
    apiRequest(`/event-registrations/${registrationId}/cancel`, {
      method: 'POST',
    }),

  getMyTeams: () => apiRequest('/teams/me'),
  createTeam: (payload) =>
    apiRequest('/teams', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  joinTeam: (payload) =>
    apiRequest('/teams/join', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  addTeamMember: (teamId, identifier) =>
    apiRequest(`/teams/${teamId}/members`, {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    }),

  getAnnouncements: () => apiRequest('/announcements'),
};
