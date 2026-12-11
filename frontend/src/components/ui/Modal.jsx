import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

const MODAL_SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({ isOpen, onClose, title, description, children, footer, size = 'md' }) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const bodyRef = useRef(null);
  const closeBtnRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousActive = document.activeElement;

    // Focus the first enabled form control once on open (or close button for non-form dialogs).
    // Never depend on `onClose` here so parent re-renders while typing never steal input focus.
    const initialFormControl = bodyRef.current?.querySelector(
      'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])',
    );
    if (initialFormControl && typeof initialFormControl.focus === 'function') {
      initialFormControl.focus();
    } else {
      closeBtnRef.current?.focus();
    }

    function getFocusableElements() {
      if (!dialogRef.current) return [];
      return Array.from(dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.closest('[hidden], [aria-hidden="true"]'),
      );
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onCloseRef.current?.();
        return;
      }
      if (e.key === 'Tab') {
        const focusable = getFocusableElements();
        if (focusable.length === 0) {
          e.preventDefault();
          dialogRef.current?.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !dialogRef.current?.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !dialogRef.current?.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousActive && typeof previousActive.focus === 'function') {
        previousActive.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/85 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onCloseRef.current?.();
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${MODAL_SIZES[size] || MODAL_SIZES.md} max-h-[90vh] flex flex-col rounded-xl border border-[#D4AF37]/25 bg-[#0A0A0A] shadow-qn-elevated focus:outline-none`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#D4AF37]/25 px-6 py-4 shrink-0">
          <div>
            <h3 id={titleId} className="font-display text-lg font-semibold text-[#FFFFFF]">
              {title}
            </h3>
            {description && <p className="mt-1 text-xs text-[#B8B8B8]">{description}</p>}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => onCloseRef.current?.()}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#B8B8B8] hover:bg-[#141414] hover:text-[#FFFFFF] transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div ref={bodyRef} className="flex-1 overflow-y-auto px-6 py-5 text-sm text-[#FFFFFF]">
          {children}
        </div>
        {footer && (
          <div className="flex items-center justify-end gap-3 border-t border-[#D4AF37]/25 px-6 py-4 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
