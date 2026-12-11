/**
 * Fine scientific coordinate backdrop with subtle axis tick marks.
 */
export function ScientificLinePattern({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden opacity-60 ${className}`}
    >
      <div className="scientific-grid-bg h-full w-full" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 20%, rgba(245, 176, 65, 0.08) 0%, rgba(0, 0, 0, 0.94) 72%)',
        }}
      />
    </div>
  );
}
