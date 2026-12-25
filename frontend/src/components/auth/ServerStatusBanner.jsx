import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useInRouterContext, useLocation } from 'react-router-dom';
import { useBackendReadiness } from '../../hooks/useBackendReadiness';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Loading';

const AUTH_ROUTES = new Set(['/login', '/register', '/forgot-password', '/reset-password']);

export function ServerStatusBanner({
  status,
  message,
  readyText = 'Server ready. You can now sign in.',
  onRetry,
}) {
  if (!status || status === 'idle') return null;

  if (status === 'ready') {
    return (
      <div
        role="status"
        className="flex items-center gap-2.5 rounded-lg border border-[#D4AF37]/35 bg-[#000000]/80 px-3.5 py-2.5 text-xs text-[#F5B041]"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
        <span>{readyText || message}</span>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-[#D4AF37]/55 bg-[#0A0A0A] px-3.5 py-3 text-xs text-[#FFFFFF]"
      >
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#F5B041] mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-medium text-[#F5B041]">Server Connection Issue</p>
            <p className="mt-0.5 text-[#B8B8B8]">{message}</p>
          </div>
        </div>
        {onRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={RefreshCw}
            onClick={onRetry}
            className="shrink-0"
          >
            Retry Connection
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-lg border border-[#D4AF37]/40 bg-[#0A0A0A] px-3.5 py-2.5 text-xs text-[#B8B8B8]"
    >
      <Spinner size="sm" className="mt-0.5 shrink-0" />
      <div>
        <p className="font-medium text-[#F5B041]">{message}</p>
        {status === 'waking' && (
          <p className="mt-0.5">
            First connection after inactivity may take up to 3–4 minutes while the server starts.
          </p>
        )}
      </div>
    </div>
  );
}

function useSafePathname() {
  const inRouter = useInRouterContext();
  if (!inRouter) return '';
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useLocation().pathname;
}

export function GlobalServerWakeBanner({ className = '' }) {
  const pathname = useSafePathname();
  const { status, message, elapsedSeconds, maxWaitSeconds, retryReadiness } = useBackendReadiness({
    autoCheck: false,
  });
  const hadWakeNoticeRef = useRef(false);
  const [showRecoveredNotice, setShowRecoveredNotice] = useState(false);

  useEffect(() => {
    if (status === 'waking' || status === 'error') {
      hadWakeNoticeRef.current = true;
      setShowRecoveredNotice(false);
      return undefined;
    }
    if (status === 'ready' && hadWakeNoticeRef.current) {
      hadWakeNoticeRef.current = false;
      setShowRecoveredNotice(true);
      const timer = setTimeout(() => setShowRecoveredNotice(false), 3500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [status]);

  if (AUTH_ROUTES.has(pathname)) {
    return null;
  }

  if (showRecoveredNotice && status === 'ready') {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/40 bg-[#0A0A0A] px-4 py-2.5 text-xs text-[#F5B041] ${className}`}
      >
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
          <span>QuantaNova server is active — live content synchronized.</span>
        </div>
      </div>
    );
  }

  if (status === 'waking') {
    const progressPct = Math.min(100, Math.max(6, Math.round((elapsedSeconds / Math.max(1, maxWaitSeconds)) * 100)));
    return (
      <div
        role="status"
        aria-live="polite"
        className={`rounded-xl border border-[#D4AF37]/45 bg-[#0A0A0A] px-4 py-3 text-xs shadow-[0_0_24px_rgba(212,175,55,0.08)] ${className}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-3">
            <Spinner size="sm" label="Waking QuantaNova server" className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-[#F5B041]">Waking QuantaNova Server…</p>
              <p className="mt-0.5 text-[#B8B8B8]">
                Our server is starting up after inactivity. Content will load automatically once ready.
              </p>
            </div>
          </div>
          <span className="self-start sm:self-center shrink-0 rounded-md border border-[#D4AF37]/30 bg-[#000000] px-2.5 py-1 font-mono text-[11px] text-[#D4AF37]">
            {elapsedSeconds}s / {maxWaitSeconds}s
          </span>
        </div>
        <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#1A160B]" aria-hidden="true">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F5B041] transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/60 bg-[#0A0A0A] px-4 py-3 text-xs text-[#FFFFFF] ${className}`}
      >
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#F5B041] mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#F5B041]">QuantaNova Server Unavailable</p>
            <p className="mt-0.5 text-[#B8B8B8]">
              {message || 'The server did not respond within 180 seconds. Please retry.'}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={RefreshCw}
          onClick={() => retryReadiness().catch(() => null)}
          className="shrink-0"
        >
          Retry Now
        </Button>
      </div>
    );
  }

  return null;
}
