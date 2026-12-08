import { forwardRef } from 'react';

const BASE_FIELD_CLASS =
  'w-full rounded-lg border border-[#252525] bg-[#101010] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 transition-colors focus:border-[#B89A5A] focus:outline-none focus:ring-1 focus:ring-[#B89A5A] disabled:cursor-not-allowed disabled:opacity-50';

export const Input = forwardRef(function Input({ className = '', ...props }, ref) {
  return <input ref={ref} className={`${BASE_FIELD_CLASS} ${className}`} {...props} />;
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
        className="mt-0.5 h-4 w-4 rounded border-[#252525] bg-[#101010] accent-[#B89A5A] focus:ring-2 focus:ring-[#D8BD83]"
      />
      <span className="text-sm leading-snug">
        <span className="block font-medium text-[#F5F5F5]">{label}</span>
        {description && <span className="block text-xs text-[#A3A3A3] mt-0.5">{description}</span>}
      </span>
    </label>
  );
}
