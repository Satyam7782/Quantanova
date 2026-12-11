import { Info } from 'lucide-react';

export function SampleBanner({ source, label = 'Showing clearly labelled sample preview entries until the live backend API is connected.' }) {
  if (source !== 'sample') return null;
  return (
    <div
      role="note"
      className="flex items-start gap-3 rounded-xl border border-[#D4AF37]/40 bg-[#0A0A0A] px-4 py-3 text-xs text-[#B8B8B8]"
    >
      <Info className="h-4 w-4 shrink-0 text-[#F5B041] mt-0.5" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}
