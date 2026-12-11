import { AlertTriangle, RotateCw } from 'lucide-react';
import { Button } from './Button';

export function ErrorState({
  title = 'Unable to load content',
  message = 'An error occurred while communicating with the service.',
  correlationId,
  onRetry,
  className = '',
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center rounded-xl border border-[#D4AF37]/50 bg-[#0A0A0A] px-6 py-10 text-center ${className}`}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#141414] text-[#F5B041]">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-base font-semibold text-[#FFFFFF]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#B8B8B8]">{message}</p>
      {correlationId && (
        <p className="mt-2 font-mono text-xs text-[#B8B8B8]">Ref: {correlationId}</p>
      )}
      {onRetry && (
        <Button variant="outline" size="sm" leftIcon={RotateCw} onClick={onRetry} className="mt-5">
          Try Again
        </Button>
      )}
    </div>
  );
}
