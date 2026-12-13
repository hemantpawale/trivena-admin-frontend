import React from 'react';

export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

/**
 * Heritage Modern editorial page header with Playfair Display title and action controls.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  title,
  description,
  subtitle,
  actions,
}) => {
  const helperText = subtitle ?? description;

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 pb-1">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-medium tracking-wide text-[var(--trivena-text-muted-aa)] mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="font-serif font-medium text-[20px] sm:text-[24px] text-[var(--trivena-text-primary)] leading-tight tracking-[-0.01em]">
          {title}
        </h1>
        {helperText && (
          <p className="text-[13px] font-normal text-[var(--trivena-text-muted-aa)] mt-1 max-w-2xl leading-snug">
            {helperText}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      )}
    </div>
  );
};
