import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  side?: 'left' | 'right';
  widthClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Accessible slide-over drawer supporting keyboard Escape and backdrop dismiss.
 */
export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  side = 'right',
  widthClass = 'w-full max-w-md',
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

  const sidePosition = side === 'left' ? 'left-0 border-r' : 'right-0 border-l';

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Side panel'}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#2b1a12]/45 transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        className={`fixed inset-y-0 ${sidePosition} ${widthClass} bg-white border-[var(--trivena-border)] shadow-[0_8px_24px_rgba(43,26,18,0.14)] flex flex-col z-10 transition-transform duration-200 ease-out`}
      >
        {(title || subtitle) && (
          <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--trivena-border)] bg-[var(--trivena-cream)]/60">
            <div className="min-w-0">
              {title && (
                <h2 className="font-serif text-[18px] font-medium text-[var(--trivena-text-primary)] truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-[12px] font-normal text-[var(--trivena-text-muted-aa)] mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-[8px] flex items-center justify-center text-[var(--trivena-text-muted-aa)] hover:text-[var(--trivena-text-primary)] hover:bg-[#f7f1e8] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {footer && (
          <div className="px-5 py-3.5 border-t border-[var(--trivena-border)] bg-[var(--trivena-cream)]/40 pb-safe">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
