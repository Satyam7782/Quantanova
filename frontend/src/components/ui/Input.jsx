import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState } from 'react';

const BASE_FIELD_CLASS =
  'w-full rounded-lg border border-[#D4AF37]/25 bg-[#000000] px-3.5 py-2.5 text-sm text-[#FFFFFF] placeholder:text-[#B8B8B8]/70 transition-colors focus:border-[#D4AF37] focus:outline-none focus:ring-1 focus:ring-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-50';

export const Input = forwardRef(function Input(
  { className = '', type = 'text', allowPasswordToggle = false, ...props },
  ref,
) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const canToggle = type === 'password' && allowPasswordToggle;
  const resolvedType = canToggle && passwordVisible ? 'text' : type;

  if (canToggle) {
    return (
      <div className="relative">
        <input
          ref={ref}
          type={resolvedType}
          className={`${BASE_FIELD_CLASS} pr-10 ${className}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setPasswordVisible((prev) => !prev)}
          aria-label={passwordVisible ? 'Hide characters' : 'Reveal characters'}
          title={passwordVisible ? 'Hide password' : 'Show password'}
          aria-pressed={passwordVisible}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#B8B8B8] hover:text-[#F5B041] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B041]"
        >
          {passwordVisible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    );
  }

  return <input ref={ref} type={resolvedType} className={`${BASE_FIELD_CLASS} ${className}`} {...props} />;
});

export const Textarea = forwardRef(function Textarea({ rows = 4, className = '', ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={`${BASE_FIELD_CLASS} resize-y ${className}`} {...props} />;
});

export function Checkbox({ id, label, description, checked, onChange, disabled = false, className = '' }) {
  return (
    <label
      htmlFor={id}
      className={`flex items-start gap-3 cursor-pointer select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${className}`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="mt-0.5 h-4 w-4 rounded border-[#D4AF37]/25 bg-[#000000] accent-[#D4AF37] focus:ring-2 focus:ring-[#F5B041]"
      />
      <span className="text-sm leading-snug">
        <span className="block font-medium text-[#FFFFFF]">{label}</span>
        {description && <span className="block text-xs text-[#B8B8B8] mt-0.5">{description}</span>}
      </span>
    </label>
  );
}
