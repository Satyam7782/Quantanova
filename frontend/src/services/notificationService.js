import { apiRequest } from './apiClient';

export const notificationService = {
  listNotifications: ({ unreadOnly = false, page = 0, size = 20 } = {}) => {
    const qs = new URLSearchParams({
      unreadOnly: String(Boolean(unreadOnly)),
      page: String(page),
      size: String(size),
    });
    return apiRequest(`/notifications?${qs.toString()}`);
  },
  getUnreadCount: () => apiRequest('/notifications/unread-count'),
  markAsRead: (id) =>
    apiRequest(`/notifications/${id}/read`, {
      method: 'PATCH',
    }),
  markAllAsRead: () =>
    apiRequest('/notifications/read-all', {
      method: 'POST',
    }),
};
