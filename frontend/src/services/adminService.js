import { apiRequest, downloadAuthorizedFile, uploadMultipartFile } from './apiClient';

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
  uploadFile: (folder, file, options) => uploadMultipartFile(folder, file, options),

  // Membership & Applications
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

  // Events, Attendance & Teams
  listEvents: (params = {}) =>
    apiRequest(`/events/admin${toQueryString({ size: 10, ...params })}`),
  createEvent: (payload) =>
    apiRequest('/events', { method: 'POST', body: JSON.stringify(payload) }),
  updateEvent: (id, payload) =>
    apiRequest(`/events/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  cancelEvent: (id) =>
    apiRequest(`/events/${id}`, { method: 'DELETE' }),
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

  // Committee & Leadership (Task 4)
  listCommittee: () => apiRequest('/committee?includeInactive=true'),
  createCommittee: (payload) =>
    apiRequest('/committee', { method: 'POST', body: JSON.stringify(payload) }),
  updateCommittee: (id, payload) =>
    apiRequest(`/committee/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCommittee: (id) =>
    apiRequest(`/committee/${id}`, { method: 'DELETE' }),

  // Domains & Projects (Task 5)
  listDomains: () => apiRequest('/domains'),
  listProjects: (params = {}) =>
    apiRequest(`/projects/admin${toQueryString({ size: 10, ...params })}`),
  createProject: (payload) =>
    apiRequest('/projects', { method: 'POST', body: JSON.stringify(payload) }),
  updateProject: (id, payload) =>
    apiRequest(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  setProjectPublished: (id, published) =>
    apiRequest(`/projects/${id}/publish${toQueryString({ published })}`, { method: 'PATCH' }),
  deleteProject: (id) =>
    apiRequest(`/projects/${id}`, { method: 'DELETE' }),

  // Announcements (Task 6)
  listAnnouncements: () => apiRequest('/announcements/admin'),
  createAnnouncement: (payload) =>
    apiRequest('/announcements', { method: 'POST', body: JSON.stringify(payload) }),
  updateAnnouncement: (id, payload) =>
    apiRequest(`/announcements/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  setAnnouncementState: (id, params) =>
    apiRequest(`/announcements/${id}/state${toQueryString(params)}`, { method: 'PATCH' }),
  deleteAnnouncement: (id) =>
    apiRequest(`/announcements/${id}`, { method: 'DELETE' }),

  // Gallery (Task 7)
  listGallery: (params = {}) =>
    apiRequest(`/gallery${toQueryString({ size: 12, ...params })}`),
  createGalleryItem: (payload) =>
    apiRequest('/gallery', { method: 'POST', body: JSON.stringify(payload) }),
  updateGalleryItem: (id, payload) =>
    apiRequest(`/gallery/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteGalleryItem: (id) =>
    apiRequest(`/gallery/${id}`, { method: 'DELETE' }),

  // Resources (Task 8)
  listResources: (params = {}) =>
    apiRequest(`/resources/admin${toQueryString({ size: 10, ...params })}`),
  createResource: (payload) =>
    apiRequest('/resources', { method: 'POST', body: JSON.stringify(payload) }),
  updateResource: (id, payload) =>
    apiRequest(`/resources/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  setResourcePublished: (id, published) =>
    apiRequest(`/resources/${id}/publish${toQueryString({ published })}`, { method: 'PATCH' }),
  deleteResource: (id) =>
    apiRequest(`/resources/${id}`, { method: 'DELETE' }),

  // Achievements (Task 9)
  listAchievements: (params = {}) =>
    apiRequest(`/achievements/admin${toQueryString({ size: 10, ...params })}`),
  createAchievement: (payload) =>
    apiRequest('/achievements', { method: 'POST', body: JSON.stringify(payload) }),
  updateAchievement: (id, payload) =>
    apiRequest(`/achievements/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  setAchievementPublished: (id, published) =>
    apiRequest(`/achievements/${id}/publish${toQueryString({ published })}`, { method: 'PATCH' }),
  deleteAchievement: (id) =>
    apiRequest(`/achievements/${id}`, { method: 'DELETE' }),

  // Contact & Collaborations (Task 10)
  listMessages: (params = {}) =>
    apiRequest(`/contact${toQueryString({ size: 10, ...params })}`),
  updateMessageStatus: (id, payload) =>
    apiRequest(`/contact/${id}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Admin Users & Permissions (Task 11 & 14)
  listUsers: (params = {}) =>
    apiRequest(`/users${toQueryString({ size: 15, ...params })}`),
  createAdminUser: (payload) =>
    apiRequest('/users/admin', { method: 'POST', body: JSON.stringify(payload) }),
  updateUserRole: (id, payload) =>
    apiRequest(`/users/${id}/role`, { method: 'PATCH', body: JSON.stringify(payload) }),
  issueRecoveryToken: (id) =>
    apiRequest(`/users/${id}/recovery-token`, { method: 'POST' }),
  getMyPermissions: () => apiRequest('/users/permissions'),

  // Website Settings & Audit Logs (Task 12 & 13)
  listSettings: () => apiRequest('/admin/settings'),
  updateSetting: (key, settingValue) =>
    apiRequest(`/admin/settings/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: JSON.stringify({ settingValue }),
    }),
  listAuditLogs: (params = {}) =>
    apiRequest(`/admin/audit-logs${toQueryString({ size: 20, ...params })}`),
};
