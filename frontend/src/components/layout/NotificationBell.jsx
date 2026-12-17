import { Bell, Check, CheckCheck, ExternalLink, RefreshCw } from 'lucide-react';
import { useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../contexts/AuthContext';
import { NotificationContext } from '../../contexts/NotificationContext';
import { ToastContext } from '../../contexts/ToastContext';
import { ADMIN_ROLE_PERMISSIONS, hasAdminPermission } from '../../utils/constants';

const ADMIN_ROUTE_PERMISSIONS = [
  { prefix: '/admin/applications', permission: 'APPLICATIONS_REVIEW' },
  { prefix: '/admin/members', permission: 'MEMBERS_READ' },
  { prefix: '/admin/events', permission: 'EVENTS_MANAGE' },
  { prefix: '/admin/teams', permission: 'TEAMS_MANAGE' },
  { prefix: '/admin/messages', permission: 'CONTACT_MANAGE' },
  { prefix: '/admin/contact', permission: 'CONTACT_MANAGE' },
  { prefix: '/admin/projects', permission: 'TECHNICAL_CONTENT_MANAGE' },
  { prefix: '/admin/resources', permission: 'TECHNICAL_CONTENT_MANAGE' },
  { prefix: '/admin/achievements', permission: 'ANNOUNCEMENTS_MANAGE' },
  { prefix: '/admin/announcements', permission: 'ANNOUNCEMENTS_MANAGE' },
  { prefix: '/admin/gallery', permission: 'GALLERY_MANAGE' },
  { prefix: '/admin/committee', permission: 'COMMITTEE_MANAGE' },
  { prefix: '/admin/users', permission: 'USERS_MANAGE' },
  { prefix: '/admin/settings', permission: 'SETTINGS_MANAGE' },
  { prefix: '/admin/audit-logs', permission: 'AUDIT_LOGS_READ' },
];

export function canAccessNotificationLink(user, linkPath) {
  if (!linkPath || typeof linkPath !== 'string') return false;
  const trimmed = linkPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (trimmed === '/admin/contact') return Boolean(user?.role && hasAdminPermission(user.role, 'CONTACT_MANAGE'));

  if (trimmed.startsWith('/admin')) {
    if (!user?.role || !ADMIN_ROLE_PERMISSIONS[user.role]) return false;
    const rule = ADMIN_ROUTE_PERMISSIONS.find((entry) => trimmed.startsWith(entry.prefix));
    if (rule) {
      return hasAdminPermission(user.role, rule.permission);
    }
    return true;
  }

  if (trimmed === '/announcements') {
    return Boolean(user?.role);
  }

  if (trimmed.startsWith('/portal')) {
    return Boolean(user?.role);
  }

  return true;
}

function normalizeNavigationTarget(linkPath) {
  if (!linkPath) return null;
  if (linkPath === '/admin/contact') return '/admin/messages';
  if (linkPath === '/announcements') return '/portal';
  return linkPath;
}

function formatNotificationTime(value) {
  if (!value) return '';
  try {
    return new Date(value).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function formatUnreadBadge(count) {
  const num = Number(count || 0);
  if (!Number.isFinite(num) || num <= 0) return '';
  return num > 9 ? '9+' : String(num);
}

export function NotificationBell() {
  const auth = useContext(AuthContext);
  const notificationCtx = useContext(NotificationContext);
  const toastCtx = useContext(ToastContext);
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [localMarkingIds, setLocalMarkingIds] = useState([]);
  const [panelStyle, setPanelStyle] = useState({});
  const localMarkingRef = useRef(new Set());
  const containerRef = useRef(null);
  const bellButtonRef = useRef(null);

  const notifications = notificationCtx?.notifications || [];
  const unreadCount = notificationCtx?.unreadCount ?? 0;
  const unreadStale = Boolean(notificationCtx?.unreadStale);
  const contextMarkingIds = notificationCtx?.markingIds || [];
  const filter = notificationCtx?.filter || 'ALL';
  const loading = Boolean(notificationCtx?.loading);
  const error = notificationCtx?.error || '';
  const badgeLabel = formatUnreadBadge(unreadCount);

  useEffect(() => {
    if (!open) {
      setPanelStyle({});
      return undefined;
    }

    function findFixedContainingBlock(el) {
      let node = el?.parentElement || null;
      while (node && node !== document.documentElement) {
        const styles = window.getComputedStyle ? window.getComputedStyle(node) : null;
        if (styles) {
          const hasBackdrop =
            (styles.backdropFilter && styles.backdropFilter !== 'none') ||
            (styles.webkitBackdropFilter && styles.webkitBackdropFilter !== 'none');
          const hasTransform = styles.transform && styles.transform !== 'none';
          const hasFilter = styles.filter && styles.filter !== 'none';
          const hasPerspective = styles.perspective && styles.perspective !== 'none';
          const hasContain = ['layout', 'paint', 'strict', 'content'].some((token) =>
            (styles.contain || '').split(/\s+/).includes(token)
          );
          if (hasBackdrop || hasTransform || hasFilter || hasPerspective || hasContain) {
            return node;
          }
        }
        node = node.parentElement;
      }
      return null;
    }

    function updatePosition() {
      const el = containerRef.current;
      if (!el || typeof window === 'undefined') return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setPanelStyle({});
        return;
      }
      const vw = window.innerWidth || 1024;
      const vh = window.innerHeight || 768;
      if (vw < 768) {
        const cb = findFixedContainingBlock(el);
        const cbRect = cb ? cb.getBoundingClientRect() : null;
        const viewportTop = Math.max(12, Math.min(rect.bottom + 8, vh - 160));
        const topPx = cbRect ? Math.max(8, Math.round(viewportTop - cbRect.top)) : Math.round(viewportTop);
        const maxHeightPx = Math.max(140, Math.round(vh - viewportTop - 12));
        setPanelStyle({ top: `${topPx}px`, maxHeight: `${maxHeightPx}px` });
        return;
      }

      const panelWidth = Math.min(384, vw - 24);
      const naturalLeft = rect.right - panelWidth;
      if (naturalLeft < 12) {
        const shiftRight = 12 - naturalLeft;
        setPanelStyle({ right: `${-Math.round(shiftRight)}px`, width: `${panelWidth}px` });
      } else {
        setPanelStyle({});
      }
    }

    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        const activeInside = containerRef.current?.contains(document.activeElement);
        setOpen(false);
        if (activeInside) {
          bellButtonRef.current?.focus();
        }
      }
    }

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!auth?.user) {
    return null;
  }

  function isItemMarking(id) {
    return localMarkingRef.current.has(id) || localMarkingIds.includes(id) || contextMarkingIds.includes(id);
  }

  async function runMarkAsRead(id) {
    if (!notificationCtx?.markAsRead || !id || isItemMarking(id)) return;
    localMarkingRef.current.add(id);
    setLocalMarkingIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    try {
      await notificationCtx.markAsRead(id);
    } finally {
      localMarkingRef.current.delete(id);
      setLocalMarkingIds((prev) => prev.filter((entry) => entry !== id));
    }
  }

  async function handleToggle() {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && notificationCtx?.refreshNotifications) {
      await notificationCtx.refreshNotifications(filter);
    }
  }

  async function handleFilterChange(nextFilter) {
    if (notificationCtx?.setFilter) {
      notificationCtx.setFilter(nextFilter);
    }
    if (notificationCtx?.refreshNotifications) {
      await notificationCtx.refreshNotifications(nextFilter);
    }
  }

  async function handleMarkAll() {
    if (!notificationCtx?.markAllAsRead || unreadCount <= 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await notificationCtx.markAllAsRead();
      toastCtx?.addToast?.({
        title: 'Notifications Cleared',
        message: 'All notifications marked as read.',
        tone: 'success',
      });
    } catch (err) {
      toastCtx?.addToast?.({
        title: 'Action Failed',
        message: err?.message || 'Unable to mark notifications as read.',
        tone: 'warning',
      });
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleMarkOne(event, id) {
    event.stopPropagation();
    if (!notificationCtx?.markAsRead || isItemMarking(id)) return;
    try {
      await runMarkAsRead(id);
    } catch (err) {
      toastCtx?.addToast?.({
        title: 'Action Failed',
        message: err?.message || 'Unable to mark notification as read.',
        tone: 'warning',
      });
    }
  }

  async function handleItemClick(item) {
    if (!item.read && notificationCtx?.markAsRead && !isItemMarking(item.id)) {
      await runMarkAsRead(item.id).catch(() => null);
    }
    const target = normalizeNavigationTarget(item.linkPath);
    if (target && canAccessNotificationLink(auth.user, item.linkPath)) {
      setOpen(false);
      navigate(target);
    } else if (target) {
      setOpen(false);
      toastCtx?.addToast?.({
        title: 'Navigation Restricted',
        message: 'You do not have access to open the linked module.',
        tone: 'info',
      });
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={bellButtonRef}
        type="button"
        onClick={handleToggle}
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#0A0A0A] text-[#F5F5F5] hover:border-[#F5B041] hover:text-[#F5B041] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {badgeLabel && (
          <span
            data-testid="notification-unread-badge"
            className="absolute -top-1 -right-1 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold leading-none text-[#FFFFFF] shadow-sm"
          >
            {badgeLabel}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notification Center"
          style={panelStyle}
          className="fixed inset-x-3 top-16 sm:inset-x-4 md:inset-auto md:top-auto md:absolute md:right-0 md:mt-2.5 flex flex-col w-auto max-w-[calc(100vw-1.5rem)] md:w-96 md:max-w-[calc(100vw-2rem)] rounded-xl border border-[#D4AF37]/35 bg-[#0A0A0A] shadow-qn-elevated z-50 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#D4AF37]/25 px-4 py-3 bg-[#101010]">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#F5F5F5]">Notifications</h2>
              <p className="text-[11px] text-[#A3A3A3] truncate">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                {unreadStale && !error ? ' · Sync delayed' : ''}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => notificationCtx?.refreshNotifications?.(filter)}
                aria-label="Refresh notifications"
                className="rounded-md p-1.5 text-[#A3A3A3] hover:bg-[#1E1E1E] hover:text-[#F5F5F5] transition-colors"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleMarkAll}
                disabled={unreadCount <= 0 || markingAll}
                className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/30 px-2.5 py-1 text-[11px] font-medium text-[#F5B041] hover:bg-[#D4AF37]/15 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mark All as Read</span>
              </button>
            </div>
          </div>

          <div className="flex border-b border-[#D4AF37]/20 bg-[#0E0E0E] px-3 py-2 gap-2" role="tablist" aria-label="Notification filter">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'ALL'}
              onClick={() => handleFilterChange('ALL')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                filter === 'ALL'
                  ? 'bg-[#D4AF37]/20 text-[#F5B041] border border-[#D4AF37]/40'
                  : 'text-[#A3A3A3] hover:text-[#F5F5F5]'
              }`}
            >
              All
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'UNREAD'}
              onClick={() => handleFilterChange('UNREAD')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                filter === 'UNREAD'
                  ? 'bg-[#D4AF37]/20 text-[#F5B041] border border-[#D4AF37]/40'
                  : 'text-[#A3A3A3] hover:text-[#F5F5F5]'
              }`}
            >
              Unread{unreadCount > 0 ? ` (${badgeLabel})` : ''}
            </button>
          </div>

          <div className="flex-1 min-h-0 max-h-[min(24rem,calc(100vh-11rem))] overflow-y-auto divide-y divide-[#D4AF37]/15">
            {loading && notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#A3A3A3]">
                Loading notifications...
              </div>
            ) : error ? (
              <div className="px-4 py-6 text-center space-y-2">
                <p className="text-xs text-[#FCA5A5]">{error}</p>
                <button
                  type="button"
                  onClick={() => notificationCtx?.refreshNotifications?.(filter)}
                  className="text-xs text-[#F5B041] underline hover:text-[#FFFFFF]"
                >
                  Try again
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-8 text-center space-y-1">
                <p className="text-sm font-medium text-[#F5F5F5]">
                  {filter === 'UNREAD' ? 'No unread notifications' : 'No notifications yet'}
                </p>
                <p className="text-xs text-[#A3A3A3]">
                  Updates about events, membership, and announcements will appear here.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const canNavigate = Boolean(item.linkPath && canAccessNotificationLink(auth.user, item.linkPath));
                return (
                  <div
                    key={item.id}
                    className={`px-4 py-3 transition-colors ${!item.read ? 'bg-[#D4AF37]/[0.06]' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {!item.read && (
                          <span
                            aria-label="Unread notification"
                            className="h-2 w-2 shrink-0 rounded-full bg-[#DC2626]"
                          />
                        )}
                        <span className="rounded bg-[#1E1E1E] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#D8BD83]">
                          {item.category}
                        </span>
                        <span className="text-[11px] text-[#A3A3A3] truncate">
                          {formatNotificationTime(item.createdAt)}
                        </span>
                      </div>

                      {!item.read && (
                        <button
                          type="button"
                          onClick={(e) => handleMarkOne(e, item.id)}
                          disabled={isItemMarking(item.id)}
                          aria-label={`Mark ${item.title} as read`}
                          className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[#F5B041] hover:bg-[#D4AF37]/15 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>{isItemMarking(item.id) ? 'Marking...' : 'Mark as Read'}</span>
                        </button>
                      )}
                    </div>

                    {canNavigate ? (
                      <button
                        type="button"
                        onClick={() => handleItemClick(item)}
                        className="mt-1 block w-full rounded px-2 py-1 text-left transition-colors hover:bg-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                      >
                        <p className={`text-xs font-semibold ${!item.read ? 'text-[#FFFFFF]' : 'text-[#D4D4D4]'}`}>
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#A3A3A3] line-clamp-2">
                          {item.message}
                        </p>
                        <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#F5B041]">
                          <span>View details</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </span>
                      </button>
                    ) : (
                      <div className="mt-1">
                        <p className={`text-xs font-semibold ${!item.read ? 'text-[#FFFFFF]' : 'text-[#D4D4D4]'}`}>
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#A3A3A3] line-clamp-2">
                          {item.message}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
