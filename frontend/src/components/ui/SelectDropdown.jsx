import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

export function Select({ options = [], value, onChange, placeholder = 'Select an option', className = '', ...props }) {
  return (
    <select
      value={value}
      onChange={onChange}
      className={`w-full rounded-lg border border-[#D4AF37]/25 bg-[#000000] px-3.5 py-2.5 text-sm text-[#FFFFFF] transition-colors focus:border-[#D4AF37] focus:outline-none focus:ring-1 focus:ring-[#D4AF37] disabled:opacity-50 ${className}`}
      {...props}
    >
      {placeholder && (
        <option value="" className="bg-[#000000] text-[#B8B8B8]">
          {placeholder}
        </option>
      )}
      {options.map((opt) => (
        <option key={opt.value} value={opt.value} className="bg-[#000000] text-[#FFFFFF]">
          {opt.label}
        </option>
      ))}
    </select>
  );
}

/**
 * Keyboard-accessible custom dropdown menu for action lists and filters.
 */
export function Dropdown({
  label,
  items = [],
  selectedValue,
  onSelect,
  align = 'left',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;

    function handleOutsideClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }

    function handleEscape(e) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const activeItem = items.find((item) => item.value === selectedValue);

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center justify-between gap-2 rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3.5 py-2 text-sm text-[#FFFFFF] hover:border-[#D4AF37] transition-colors"
      >
        <span>{activeItem ? activeItem.label : label}</span>
        <ChevronDown
          className={`h-4 w-4 text-[#B8B8B8] transition-transform duration-150 ${open ? 'rotate-180 text-[#F5B041]' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className={`absolute z-40 mt-2 min-w-[12rem] rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] p-1 shadow-qn-elevated ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {items.map((item) => {
            const isSelected = item.value === selectedValue;
            return (
              <button
                key={item.value}
                type="button"
                role="menuitem"
                onClick={() => {
                  onSelect?.(item.value, item);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                  isSelected
                    ? 'bg-[#D4AF37]/15 text-[#F5B041]'
                    : 'text-[#FFFFFF] hover:bg-[#141414]'
                }`}
              >
                <span>{item.label}</span>
                {isSelected && <Check className="h-3.5 w-3.5 text-[#F5B041]" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
