import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#B89A5A] text-[#101010] border border-[#B89A5A] hover:bg-[#D8BD83] hover:border-[#D8BD83] font-semibold',
  secondary:
    'bg-[#252525] text-[#F5F5F5] border border-[#252525] hover:border-[#B89A5A] hover:text-[#D8BD83]',
  outline:
    'bg-transparent text-[#D8BD83] border border-[#B89A5A]/60 hover:bg-[#B89A5A]/10 hover:border-[#D8BD83]',
  ghost:
    'bg-transparent text-[#A3A3A3] border border-transparent hover:text-[#F5F5F5] hover:bg-[#252525]/60',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-sm gap-2.5',
};

/**
 * Primary interactive button adhering strictly to the black/charcoal/gold palette.
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8BD83] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101010] disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : LeftIcon ? (
        <LeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{children}</span>
      {!loading && RightIcon ? <RightIcon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
    </button>
  );
}
