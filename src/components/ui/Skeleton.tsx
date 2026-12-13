import React from 'react';

export interface SkeletonProps {
  className?: string;
}

/**
 * Heritage-toned loading placeholder block that respects prefers-reduced-motion.
 */
export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => {
  return (
    <div
      className={`animate-pulse motion-reduce:animate-none rounded-[8px] bg-[#ede4d6] ${className}`}
      aria-hidden="true"
    />
  );
};

export const StatCardSkeleton: React.FC = () => (
  <div className="bg-white border border-[var(--trivena-border)] rounded-[12px] p-4 sm:p-5 shadow-[0_1px_2px_rgba(43,26,18,0.06)]">
    <div className="flex items-start justify-between gap-3">
      <div className="space-y-2.5 flex-1">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-7 w-16" />
      </div>
      <Skeleton className="h-9 w-9 rounded-[8px]" />
    </div>
    <div className="mt-4 flex items-center justify-between gap-2">
      <Skeleton className="h-5 w-24 rounded-full" />
      <Skeleton className="h-3 w-16" />
    </div>
    <Skeleton className="mt-3 h-1 w-full rounded-full" />
  </div>
);

export const ChartCardSkeleton: React.FC<{ heightClass?: string }> = ({
  heightClass = 'h-[240px]',
}) => (
  <div className="bg-white border border-[var(--trivena-border)] rounded-[12px] p-5 shadow-[0_1px_2px_rgba(43,26,18,0.06)] space-y-4">
    <div className="flex items-center justify-between gap-3">
      <div className="space-y-2">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-3.5 w-48" />
      </div>
      <Skeleton className="h-8 w-40 rounded-full" />
    </div>
    <Skeleton className={`w-full rounded-[8px] ${heightClass}`} />
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="bg-white border border-[var(--trivena-border)] rounded-[12px] p-5 shadow-[0_1px_2px_rgba(43,26,18,0.06)] space-y-3">
    <div className="flex items-center justify-between gap-3">
      <Skeleton className="h-5 w-36" />
      <Skeleton className="h-8 w-28" />
    </div>
    <div className="space-y-2 pt-2">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full rounded-[8px]" />
      ))}
    </div>
  </div>
);
