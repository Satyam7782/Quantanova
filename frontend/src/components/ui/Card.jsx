export function Card({ children, interactive = false, goldAccent = false, className = '', ...props }) {
  return (
    <div
      className={`rounded-xl border bg-[rgba(10,10,10,0.88)] backdrop-blur-md transition-all duration-200 ${
        goldAccent ? 'border-[#D4AF37]/45' : 'border-[#D4AF37]/22'
      } ${
        interactive
          ? 'hover:border-[#F5B041]/65 hover:shadow-[0_0_26px_-8px_rgba(245,176,65,0.28)]'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={`px-6 pt-6 pb-3 ${className}`}>{children}</div>;
}

export function CardTitle({ children, as = 'h3', className = '' }) {
  const Tag = as === 'h1' || as === 'h2' || as === 'h3' || as === 'h4' ? as : 'h3';
  return (
    <Tag className={`font-display text-lg font-semibold text-[#FFFFFF] tracking-tight ${className}`}>
      {children}
    </Tag>
  );
}

export function CardDescription({ children, className = '' }) {
  return <p className={`mt-1 text-sm text-[#B8B8B8] leading-relaxed ${className}`}>{children}</p>;
}

export function CardContent({ children, className = '' }) {
  return <div className={`px-6 pb-6 ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return (
    <div className={`border-t border-[#D4AF37]/20 px-6 py-4 flex items-center justify-between gap-4 ${className}`}>
      {children}
    </div>
  );
}
