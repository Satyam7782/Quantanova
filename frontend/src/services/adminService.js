import { apiRequest, downloadAuthorizedFile } from './apiClient';

function toQueryString(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  const encoded = qs.toString();
  return encoded ? `?${encoded}` : '';
}

export const adminService = {
  getDashboardStats: () => apiRequest('/admin/dashboard'),

  listApplications: (params = {}) =>
    apiRequest(`/membership-applications${toQueryString({ size: 10, ...params })}`),

  reviewApplication: (id, payload) =>
    apiRequest(`/membership-applications/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listMembers: (params = {}) =>
    apiRequest(`/members${toQueryString({ size: 10, ...params })}`),

  getMemberProfile: (id) => apiRequest(`/members/${id}`),

  updateMemberStatus: (id, status) =>
    apiRequest(`/members/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  exportMembersCsv: (status) =>
    downloadAuthorizedFile(`/admin/export/members${toQueryString({ status })}`, 'quantanova-members.csv'),

  listEvents: (params = {}) =>
    apiRequest(`/events/admin${toQueryString({ size: 10, ...params })}`),

  createEvent: (payload) =>
    apiRequest('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEvent: (id, payload) =>
    apiRequest(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  cancelEvent: (id) =>
    apiRequest(`/events/${id}`, {
      method: 'DELETE',
    }),

  getEventParticipants: (eventId) => apiRequest(`/event-registrations/event/${eventId}`),

  getAttendanceReport: (eventId) => apiRequest(`/event-registrations/event/${eventId}/report`),

  updateAttendance: (registrationId, attendanceStatus) =>
    apiRequest(`/event-registrations/${registrationId}/attendance`, {
      method: 'PATCH',
      body: JSON.stringify({ attendanceStatus }),
    }),

  updateAttendanceBulk: (eventId, registrationIds, attendanceStatus) =>
    apiRequest(`/event-registrations/event/${eventId}/attendance/bulk`, {
      method: 'PATCH',
      body: JSON.stringify({ registrationIds, attendanceStatus }),
    }),

  exportEventParticipantsCsv: (eventId) =>
    downloadAuthorizedFile(`/events/${eventId}/export`, `event-${eventId}-participants.csv`),

  getEventTeams: (eventId) => apiRequest(`/teams/event/${eventId}`),

  updateTeamStatus: (teamId, status) =>
    apiRequest(`/teams/${teamId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};
