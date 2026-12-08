export function Card({ children, interactive = false, goldAccent = false, className = '', ...props }) {
  return (
    <div
      className={`rounded-xl border bg-[#161616] transition-colors duration-150 ${
        goldAccent ? 'border-[#B89A5A]/50' : 'border-[#252525]'
      } ${interactive ? 'hover:border-[#B89A5A]/70' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={`px-6 pt-6 pb-3 ${className}`}>{children}</div>;
}

export function CardTitle({ children, className = '' }) {
  return (
    <h3 className={`font-display text-lg font-semibold text-[#F5F5F5] tracking-tight ${className}`}>
      {children}
    </h3>
  );
}

export function CardDescription({ children, className = '' }) {
  return <p className={`mt-1 text-sm text-[#A3A3A3] leading-relaxed ${className}`}>{children}</p>;
}

export function CardContent({ children, className = '' }) {
  return <div className={`px-6 pb-6 ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return (
    <div className={`border-t border-[#252525] px-6 py-4 flex items-center justify-between gap-4 ${className}`}>
      {children}
    </div>
  );
}
