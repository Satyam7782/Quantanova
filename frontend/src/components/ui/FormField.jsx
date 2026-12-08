import { cloneElement, isValidElement, useId } from 'react';

export function FormField({
  label,
  htmlFor,
  required = false,
  helperText,
  error,
  children,
  className = '',
}) {
  const generatedId = useId();
  const fieldId = htmlFor || generatedId;
  const helperId = `${fieldId}-helper`;
  const errorId = `${fieldId}-error`;

  const describedBy = [helperText ? helperId : null, error ? errorId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  const enhancedChild = isValidElement(children)
    ? cloneElement(children, {
        id: children.props.id || fieldId,
        'aria-invalid': error ? 'true' : undefined,
        'aria-describedby': describedBy,
      })
    : children;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-[#F5F5F5]">
          {label}
          {required && (
            <span className="ml-1 text-[#D8BD83]" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {enhancedChild}
      {helperText && !error && (
        <p id={helperId} className="text-xs text-[#A3A3A3]">
          {helperText}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-[#D8BD83]">
          {error}
        </p>
      )}
    </div>
  );
}
