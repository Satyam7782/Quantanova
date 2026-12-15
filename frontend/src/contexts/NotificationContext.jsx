import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthContext } from './AuthContext';
import { notificationService } from '../services/notificationService';

export const NotificationContext = createContext(null);

const POLL_INTERVAL_MS = 60_000;

export function NotificationProvider({ children }) {
  const auth = useContext(AuthContext);
  const isAuthenticated = Boolean(auth?.isAuthenticated && auth?.user?.id);
  const userId = auth?.user?.id || null;

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return 0;
    }
    try {
      const res = await notificationService.getUnreadCount();
      const count = Number(res?.data?.unreadCount ?? 0);
      setUnreadCount(Number.isFinite(count) && count >= 0 ? count : 0);
      return count;
    } catch {
      return unreadCount;
    }
  }, [isAuthenticated]);

  const refreshNotifications = useCallback(
    async (overrideFilter) => {
      if (!isAuthenticated) {
        setNotifications([]);
        setUnreadCount(0);
        setError('');
        return [];
      }
      const activeFilter = overrideFilter || filter;
      setLoading(true);
      setError('');
      try {
        const [listRes, countRes] = await Promise.all([
          notificationService.listNotifications({
            unreadOnly: activeFilter === 'UNREAD',
            page: 0,
            size: 20,
          }),
          notificationService.getUnreadCount(),
        ]);
        const items = Array.isArray(listRes?.data?.content) ? listRes.data.content : [];
        const nextCount = Number(countRes?.data?.unreadCount ?? 0);
        setNotifications(items);
        setUnreadCount(Number.isFinite(nextCount) && nextCount >= 0 ? nextCount : 0);
        return items;
      } catch (err) {
        setError(err?.message || 'Unable to load notifications.');
        return [];
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated, filter]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      setError('');
      return;
    }
    refreshUnreadCount();
    const timer = setInterval(() => {
      refreshUnreadCount();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isAuthenticated, userId, refreshUnreadCount]);

  const markAsRead = useCallback(
    async (id) => {
      if (!isAuthenticated || !id) return null;
      const target = notifications.find((item) => item.id === id);
      const res = await notificationService.markAsRead(id);
      const updated = res?.data;
      setNotifications((prev) => {
        if (filter === 'UNREAD') {
          return prev.filter((item) => item.id !== id);
        }
        return prev.map((item) =>
          item.id === id
            ? { ...item, ...(updated || {}), read: true, readAt: updated?.readAt || new Date().toISOString() }
            : item
        );
      });
      if (!target || !target.read) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      return updated;
    },
    [isAuthenticated, notifications, filter]
  );

  const markAllAsRead = useCallback(async () => {
    if (!isAuthenticated) return null;
    const res = await notificationService.markAllAsRead();
    setUnreadCount(0);
    setNotifications((prev) => {
      if (filter === 'UNREAD') return [];
      const now = new Date().toISOString();
      return prev.map((item) => (item.read ? item : { ...item, read: true, readAt: now }));
    });
    return res?.data;
  }, [isAuthenticated, filter]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        filter,
        setFilter,
        loading,
        error,
        refreshUnreadCount,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}
