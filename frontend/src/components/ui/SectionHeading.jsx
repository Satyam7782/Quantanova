export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  as = 'h2',
  align = 'left',
  showRule = true,
  className = '',
}) {
  const alignment = align === 'center' ? 'text-center items-center mx-auto' : 'text-left items-start';
  const HeadingTag = as === 'h1' || as === 'h2' || as === 'h3' ? as : 'h2';

  return (
    <div className={`flex flex-col max-w-3xl ${alignment} ${className}`}>
      {eyebrow && (
        <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37] mb-2">
          {eyebrow}
        </span>
      )}
      <HeadingTag className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFFFF]">
        {title}
      </HeadingTag>
      {subtitle && (
        <p className="mt-3 text-sm sm:text-base text-[#B8B8B8] leading-relaxed">{subtitle}</p>
      )}
      {showRule && (
        <div className={`mt-5 h-px w-24 bg-gradient-to-r from-[#D4AF37] to-transparent ${align === 'center' ? 'mx-auto from-transparent via-[#D4AF37] to-transparent w-32' : ''}`} />
      )}
    </div>
  );
}
