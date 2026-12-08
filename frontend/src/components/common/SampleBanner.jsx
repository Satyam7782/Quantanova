import { Info } from 'lucide-react';

export function SampleBanner({ source, label = 'Showing clearly labelled sample preview entries until the live backend API is connected.' }) {
  if (source !== 'sample') return null;
  return (
    <div
      role="note"
      className="flex items-start gap-3 rounded-xl border border-[#B89A5A]/40 bg-[#161616] px-4 py-3 text-xs text-[#A3A3A3]"
    >
      <Info className="h-4 w-4 shrink-0 text-[#D8BD83] mt-0.5" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}
