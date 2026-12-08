const BADGE_VARIANTS = {
  gold: 'bg-[#B89A5A]/15 text-[#D8BD83] border-[#B89A5A]/45',
  champagne: 'bg-[#D8BD83] text-[#101010] border-[#D8BD83] font-semibold',
  charcoal: 'bg-[#252525] text-[#F5F5F5] border-[#252525]',
  outline: 'bg-transparent text-[#A3A3A3] border-[#252525]',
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
