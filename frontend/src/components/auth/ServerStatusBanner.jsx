import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Loading';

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
