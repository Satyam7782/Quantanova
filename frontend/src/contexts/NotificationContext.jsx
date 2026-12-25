import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AuthContext } from './AuthContext';
import { useColdStartRecoveryRefresh } from '../hooks/useBackendReadiness';
import { notificationService } from '../services/notificationService';

export const NotificationContext = createContext(null);

const POLL_INTERVAL_MS = 60_000;

export function NotificationProvider({ children }) {
  const auth = useContext(AuthContext);
  const isAuthenticated = Boolean(auth?.isAuthenticated && auth?.user?.id);
  const userId = auth?.user?.id || null;

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadStale, setUnreadStale] = useState(false);
  const [markingIds, setMarkingIds] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const markingIdsRef = useRef(new Set());
  const mutationEpochRef = useRef(0);
  const listRequestSeqRef = useRef(0);
  const filterRef = useRef(filter);
  filterRef.current = filter;

  const normalizeCount = (value) => {
    const num = Number(value ?? 0);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  };

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      setUnreadStale(false);
      return 0;
    }
    const epochAtStart = mutationEpochRef.current;
    try {
      const res = await notificationService.getUnreadCount();
      if (epochAtStart !== mutationEpochRef.current) {
        return null;
      }
      const count = normalizeCount(res?.data?.unreadCount);
      setUnreadCount(count);
      setUnreadStale(false);
      return count;
    } catch {
      if (epochAtStart === mutationEpochRef.current) {
        setUnreadStale(true);
      }
      return null;
    }
  }, [isAuthenticated]);

  const refreshNotifications = useCallback(
    async (overrideFilter) => {
      if (!isAuthenticated) {
        setNotifications([]);
        setUnreadCount(0);
        setUnreadStale(false);
        setError('');
        return [];
      }
      const activeFilter = overrideFilter || filterRef.current;
      const listSeq = ++listRequestSeqRef.current;
      const epochAtStart = mutationEpochRef.current;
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
        if (listSeq === listRequestSeqRef.current) {
          setNotifications(items);
        }
        if (epochAtStart === mutationEpochRef.current) {
          setUnreadCount(normalizeCount(countRes?.data?.unreadCount));
          setUnreadStale(false);
        }
        return items;
      } catch (err) {
        if (listSeq === listRequestSeqRef.current) {
          setError(err?.message || 'Unable to load notifications.');
        }
        return [];
      } finally {
        if (listSeq === listRequestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [isAuthenticated]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      markingIdsRef.current.clear();
      setMarkingIds([]);
      setNotifications([]);
      setUnreadCount(0);
      setUnreadStale(false);
      setError('');
      return undefined;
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
      if (markingIdsRef.current.has(id)) return null;

      const target = notifications.find((item) => item.id === id);
      if (target?.read) return target;

      markingIdsRef.current.add(id);
      setMarkingIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      const mutationEpoch = ++mutationEpochRef.current;
      try {
        const res = await notificationService.markAsRead(id);
        const updated = res?.data;
        const wasUnreadInState = target ? !target.read : true;

        setNotifications((prev) => {
          if (filterRef.current === 'UNREAD') {
            return prev.filter((item) => item.id !== id);
          }
          return prev.map((item) =>
            item.id === id
              ? { ...item, ...(updated || {}), read: true, readAt: updated?.readAt || new Date().toISOString() }
              : item
          );
        });
        if (wasUnreadInState) {
          setUnreadCount((prev) => Math.max(0, prev - 1));
        }

        // Reconcile optimistic unread count with authoritative backend count only while this epoch is latest.
        try {
          const countRes = await notificationService.getUnreadCount();
          if (mutationEpoch === mutationEpochRef.current) {
            setUnreadCount(normalizeCount(countRes?.data?.unreadCount));
            setUnreadStale(false);
          }
        } catch {
          if (mutationEpoch === mutationEpochRef.current) {
            setUnreadStale(true);
          }
        }
        return updated;
      } finally {
        markingIdsRef.current.delete(id);
        setMarkingIds((prev) => prev.filter((entry) => entry !== id));
      }
    },
    [isAuthenticated, notifications]
  );

  const markAllAsRead = useCallback(async () => {
    if (!isAuthenticated) return null;
    const mutationEpoch = ++mutationEpochRef.current;
    const res = await notificationService.markAllAsRead();
    if (mutationEpoch === mutationEpochRef.current) {
      setUnreadCount(0);
      setUnreadStale(false);
    }
    setNotifications((prev) => {
      if (filterRef.current === 'UNREAD') return [];
      const now = new Date().toISOString();
      return prev.map((item) => (item.read ? item : { ...item, read: true, readAt: now }));
    });
    return res?.data;
  }, [isAuthenticated]);

  useColdStartRecoveryRefresh(() => {
    if (isAuthenticated) {
      refreshUnreadCount();
    }
  });

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        unreadStale,
        markingIds,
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
