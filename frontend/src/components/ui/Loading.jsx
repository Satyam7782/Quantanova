export function Spinner({ size = 'md', label = 'Loading', className = '' }) {
  const dimensions = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-9 w-9' : 'h-6 w-6';
  return (
    <span role="status" aria-label={label} className={`inline-flex items-center justify-center ${className}`}>
      <svg
        className={`${dimensions} animate-spin text-[#B89A5A]`}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" stroke="#252525" strokeWidth="2.5" />
        <path
          d="M12 3a9 9 0 0 1 9 9"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function Skeleton({ className = 'h-4 w-full' }) {
  return <div className={`rounded bg-[#252525]/80 ${className}`} aria-hidden="true" />;
}

export function LoadingState({ message = 'Loading data...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-[#252525] bg-[#161616] px-6 py-12 text-center">
      <Spinner size="lg" label={message} />
      <p className="text-sm text-[#A3A3A3]">{message}</p>
    </div>
  );
}
