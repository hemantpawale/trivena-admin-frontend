import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Mobile-first bottom sheet with safe-area bottom padding and Escape dismissal.
 */
export const BottomSheet: React.FC<BottomSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#2b1a12]/50 transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet */}
      <div className="relative z-10 w-full sm:max-w-md bg-white border-t sm:border border-[var(--trivena-border)] rounded-t-[16px] sm:rounded-[12px] max-h-[88vh] flex flex-col shadow-[0_8px_28px_rgba(43,26,18,0.16)] transition-transform duration-200 ease-out">
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[var(--trivena-border)]" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-[var(--trivena-border)]">
          <div>
            <h2 className="font-serif text-[18px] font-medium text-[var(--trivena-text-primary)]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[12px] font-normal text-[var(--trivena-text-muted-aa)] mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters sheet"
            className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-1.5 -mt-1 rounded-[8px] flex items-center justify-center text-[var(--trivena-text-muted-aa)] hover:text-[var(--trivena-text-primary)] hover:bg-[#f7f1e8] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="px-4 pt-3 border-t border-[var(--trivena-border)] bg-[var(--trivena-cream)]/50 pb-safe">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
