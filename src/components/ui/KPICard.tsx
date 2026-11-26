import React from 'react';

interface KPICardProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: React.ReactNode;
  trend?: 'positive' | 'negative' | 'neutral';
  badge?: string;
}

export const KPICard: React.FC<KPICardProps> = ({
  label,
  value,
  subValue,
  icon,
  trend,
  badge,
}) => {
  return (
    <div className="bg-white border border-[#e9e1d5] rounded-xl p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#8b8176]">
          {label}
        </span>
        {icon && (
          <div className="w-8 h-8 rounded-lg bg-[#faf6ee] text-[var(--trivena-gold)] flex items-center justify-center">
            {icon}
          </div>
        )}
      </div>

      <div className="mt-1">
        <div className="font-serif font-bold text-2xl lg:text-3xl text-[var(--trivena-burgundy)] tracking-tight truncate">
          {value}
        </div>
        {(subValue || badge) && (
          <div className="flex items-center gap-2 mt-2 text-xs">
            {subValue && (
              <span
                className={`font-medium ${
                  trend === 'positive'
                    ? 'text-[#287447]'
                    : trend === 'negative'
                    ? 'text-[#a12d3b]'
                    : 'text-[#8b8176]'
                }`}
              >
                {subValue}
              </span>
            )}
            {badge && (
              <span className="bg-[#faf6ee] text-[#8b622a] border border-[#e9e1d5] px-2 py-0.5 rounded-full font-semibold">
                {badge}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
