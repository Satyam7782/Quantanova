import { Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-[#D4AF37] to-[#F5B041] text-[#000000] border border-[#F5B041]/80 hover:from-[#F5B041] hover:to-[#FFAA00] hover:shadow-[0_0_22px_-4px_rgba(245,176,65,0.45)] font-semibold',
  secondary:
    'bg-[#0A0A0A] text-[#FFFFFF] border border-[#D4AF37]/30 hover:border-[#F5B041] hover:text-[#F5B041]',
  outline:
    'bg-transparent text-[#F5B041] border border-[#D4AF37]/55 hover:bg-[#D4AF37]/10 hover:border-[#F5B041] hover:shadow-[0_0_18px_-6px_rgba(245,176,65,0.35)]',
  ghost:
    'bg-transparent text-[#B8B8B8] border border-transparent hover:text-[#FFFFFF] hover:bg-[#D4AF37]/10',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-sm gap-2.5',
};

/**
 * Primary interactive button (or router link when `to` is supplied) adhering to the luxury black and metallic gold palette.
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled = false,
  to,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading;
  const classes = `inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B041] focus-visible:ring-offset-2 focus-visible:ring-offset-[#000000] ${
    isDisabled ? 'opacity-50 pointer-events-none cursor-not-allowed' : ''
  } ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`;

  const content = (
    <>
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : LeftIcon ? (
        <LeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{children}</span>
      {!loading && RightIcon ? <RightIcon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
    </>
  );

  if (to) {
    return (
      <Link to={to} aria-disabled={isDisabled || undefined} className={classes} {...props}>
        {content}
      </Link>
    );
  }

  return (
    <button type={type} disabled={isDisabled} className={classes} {...props}>
      {content}
    </button>
  );
}
