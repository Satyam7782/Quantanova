import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

const MODAL_SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({ isOpen, onClose, title, description, children, footer, size = 'md' }) {
  const titleId = useId();
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousActive = document.activeElement;
    closeBtnRef.current?.focus();

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose?.();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousActive && typeof previousActive.focus === 'function') {
        previousActive.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101010]/85 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${MODAL_SIZES[size] || MODAL_SIZES.md} max-h-[90vh] flex flex-col rounded-xl border border-[#252525] bg-[#161616] shadow-qn-elevated`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#252525] px-6 py-4 shrink-0">
          <div>
            <h3 id={titleId} className="font-display text-lg font-semibold text-[#F5F5F5]">
              {title}
            </h3>
            {description && <p className="mt-1 text-xs text-[#A3A3A3]">{description}</p>}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#A3A3A3] hover:bg-[#252525] hover:text-[#F5F5F5] transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 text-sm text-[#F5F5F5]">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-3 border-t border-[#252525] px-6 py-4 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
