import React from 'react';
import { StatCard } from './StatCard';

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
  trend = 'neutral',
  badge,
}) => {
  const accent =
    trend === 'positive'
      ? 'success'
      : trend === 'negative'
      ? 'danger'
      : 'gold';

  const deltaVariant =
    trend === 'positive'
      ? 'success'
      : trend === 'negative'
      ? 'danger'
      : 'gold';

  return (
    <StatCard
      label={label}
      value={value}
      icon={icon ?? <span className="text-xs font-medium">₹</span>}
      deltaLabel={badge}
      deltaVariant={deltaVariant}
      helperText={subValue}
      accent={accent}
    />
  );
};
