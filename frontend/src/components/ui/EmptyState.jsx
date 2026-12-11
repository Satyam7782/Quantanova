import { Inbox } from 'lucide-react';

export function EmptyState({
  icon: Icon = Inbox,
  title = 'No records available',
  description = 'There are no items to display at the moment.',
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D4AF37]/25 bg-[#0A0A0A]/60 px-6 py-12 text-center ${className}`}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#D4AF37]/25 bg-[#000000] text-[#D4AF37]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-base font-semibold text-[#FFFFFF]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#B8B8B8] leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
