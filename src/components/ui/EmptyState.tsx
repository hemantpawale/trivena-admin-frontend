import React from 'react';
import { PackagePlus, Plus } from 'lucide-react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  compact?: boolean;
  className?: string;
}

/**
 * Warm, encouraging Heritage Modern empty state used across cards and tables.
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title = 'No stock recorded yet',
  description = 'Add your first saree purchases to start tracking inventory, margins, and sales.',
  actionLabel = 'Register sarees',
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-8 px-4' : 'py-12 px-6'
      } ${className}`}
    >
      <div
        className="w-14 h-14 rounded-full bg-[#f7f1e8] border border-[#e4d6c2] flex items-center justify-center text-[#c8962e] mb-3.5 shrink-0"
        aria-hidden="true"
      >
        <div className="w-10 h-10 rounded-full bg-[#c8962e]/12 flex items-center justify-center text-[#854f0b]">
          {icon ?? <PackagePlus className="w-5 h-5" strokeWidth={1.75} />}
        </div>
      </div>

      <h3 className="font-serif text-[17px] font-medium text-[var(--trivena-text-primary)] leading-snug">
        {title}
      </h3>
      <p className="text-[13px] font-normal text-[var(--trivena-text-muted-aa)] mt-1 max-w-md leading-relaxed">
        {description}
      </p>

      {(onAction || onSecondaryAction) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {onAction && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-[8px] bg-[var(--trivena-maroon)] hover:bg-[var(--trivena-maroon-hover)] text-white text-[13px] font-medium transition-colors duration-150 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[var(--trivena-gold-light)]" aria-hidden="true" />
              <span>{actionLabel}</span>
            </button>
          )}
          {onSecondaryAction && secondaryActionLabel && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-[8px] bg-white hover:bg-[#f7f1e8] border border-[var(--trivena-border)] text-[var(--trivena-text-primary)] text-[13px] font-medium transition-colors duration-150 cursor-pointer"
            >
              <span>{secondaryActionLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
