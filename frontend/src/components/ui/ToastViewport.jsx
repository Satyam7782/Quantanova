import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../../hooks/useToast';

const TONE_ICONS = {
  success: CheckCircle2,
  warning: AlertCircle,
  error: AlertCircle,
  info: Info,
};

export function ToastViewport() {
  const { toasts, dismissToast } = useToast();

  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed top-20 right-4 sm:right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 pl-8 sm:pl-0"
    >
      {toasts.map((toast) => {
        const Icon = TONE_ICONS[toast.tone] || Info;
        const borderClass =
          toast.tone === 'success' || toast.tone === 'warning'
            ? 'border-[#D4AF37]/70'
            : 'border-[#D4AF37]/25';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${borderClass} bg-[#0A0A0A] p-4 shadow-qn-elevated`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B041]" aria-hidden="true" />
            <div className="flex-1 text-sm">
              {toast.title && <p className="font-semibold text-[#FFFFFF]">{toast.title}</p>}
              {toast.message && <p className="mt-0.5 text-xs text-[#B8B8B8]">{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 text-[#B8B8B8] hover:bg-[#141414] hover:text-[#FFFFFF]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
