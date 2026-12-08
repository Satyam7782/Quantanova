export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  showRule = true,
  className = '',
}) {
  const alignment = align === 'center' ? 'text-center items-center mx-auto' : 'text-left items-start';

  return (
    <div className={`flex flex-col max-w-3xl ${alignment} ${className}`}>
      {eyebrow && (
        <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B89A5A] mb-2">
          {eyebrow}
        </span>
      )}
      <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F5]">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 text-sm sm:text-base text-[#A3A3A3] leading-relaxed">{subtitle}</p>
      )}
      {showRule && (
        <div className={`mt-5 h-px w-24 bg-gradient-to-r from-[#B89A5A] to-transparent ${align === 'center' ? 'mx-auto from-transparent via-[#B89A5A] to-transparent w-32' : ''}`} />
      )}
    </div>
  );
}
