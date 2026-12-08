import React from 'react';

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  ariaLabel?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Consistent card container for charts, horizontal distribution bars, and breakdown panels.
 */
export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  headerAction,
  footer,
  ariaLabel,
  children,
  className = '',
}) => {
  return (
    <section
      aria-label={ariaLabel || title}
      className={`bg-white border border-[var(--trivena-border)] hover:border-[#d5c3aa] rounded-[12px] p-4 sm:p-5 shadow-[0_1px_2px_rgba(43,26,18,0.06)] transition-colors duration-150 ease-out flex flex-col justify-between ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4">
        <div className="min-w-0">
          <h2 className="font-serif text-[18px] font-medium text-[var(--trivena-text-primary)] leading-snug">
            {title}
          </h2>
          {subtitle && (
            <p className="text-[12px] font-normal text-[var(--trivena-text-muted-aa)] mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      <div className="flex-1 min-w-0">{children}</div>

      {footer && (
        <div className="pt-3 mt-4 border-t border-[#f0e7da]">{footer}</div>
      )}
    </section>
  );
};
