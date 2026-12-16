import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Breadcrumbs({ items = [], className = '' }) {
  if (!items.length) return null;

  return (
    <nav aria-label="Breadcrumb" className={`flex items-center min-w-0 text-xs text-[#B8B8B8] ${className}`}>
      <ol className="flex flex-wrap items-center gap-1 sm:gap-1.5 min-w-0">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1 sm:gap-1.5 min-w-0 max-w-full">
              {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#B8B8B8]/60" aria-hidden="true" />}
              {isLast || !item.to ? (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  title={item.label}
                  className={`truncate max-w-[145px] sm:max-w-none ${
                    isLast ? 'font-medium text-[#F5B041]' : 'text-[#B8B8B8]'
                  }`}
                >
                  {item.label}
                </span>
              ) : (
                <Link to={item.to} title={item.label} className="truncate max-w-[90px] sm:max-w-none hover:text-[#FFFFFF] transition-colors">
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
