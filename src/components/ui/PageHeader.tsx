import React from 'react';

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  title,
  description,
  actions,
}) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-widest text-[var(--trivena-gold)] mb-1">
          {eyebrow}
        </div>
        <h1 className="font-serif font-bold text-2xl lg:text-3xl text-[var(--trivena-burgundy)] tracking-tight">
          {title}
        </h1>
        <p className="text-xs lg:text-sm text-[#8b8176] mt-1 max-w-2xl">{description}</p>
      </div>

      {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
    </div>
  );
};
