const BADGE_VARIANTS = {
  gold: 'bg-[#D4AF37]/15 text-[#F5B041] border-[#D4AF37]/45',
  blue: 'bg-[#1D4ED8]/20 text-[#93C5FD] border-[#3B82F6]/45',
  champagne: 'bg-[#F5B041] text-[#000000] border-[#F5B041] font-semibold',
  charcoal: 'bg-[#0A0A0A] text-[#FFFFFF] border-[#D4AF37]/30',
  outline: 'bg-transparent text-[#B8B8B8] border-[#D4AF37]/25',
};

export function Badge({ children, variant = 'gold', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.gold
      } ${className}`}
    >
      {children}
    </span>
  );
}
