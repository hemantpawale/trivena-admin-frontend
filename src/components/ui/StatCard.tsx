import React, { useEffect, useState } from 'react';
import { Pill, PillVariant } from './Pill';

export type StatAccent = 'maroon' | 'success' | 'warning' | 'danger' | 'gold';

export interface StatCardProps {
  label: string;
  value: number | string;
  /** Numeric target for count-up animation when value is formatted or numeric */
  numericValue?: number;
  formatValue?: (val: number) => string;
  icon: React.ReactNode;
  deltaLabel?: string;
  deltaVariant?: PillVariant;
  helperText?: string;
  progressPercent?: number;
  accent?: StatAccent;
  onClick?: () => void;
  active?: boolean;
}

const ACCENT_BAR: Record<StatAccent, string> = {
  maroon: 'bg-[var(--trivena-maroon)]',
  success: 'bg-[var(--trivena-success)]',
  warning: 'bg-[var(--trivena-warning)]',
  danger: 'bg-[var(--trivena-danger)]',
  gold: 'bg-[var(--trivena-gold)]',
};

const ICON_SURFACE: Record<StatAccent, string> = {
  maroon: 'bg-[#5a0e1c]/10 text-[var(--trivena-maroon)]',
  success: 'bg-[#eef5e6] text-[var(--trivena-success)]',
  warning: 'bg-[#fbf3e4] text-[var(--trivena-warning)]',
  danger: 'bg-[#fbeaea] text-[var(--trivena-danger)]',
  gold: 'bg-[#fbf3e4] text-[#854f0b]',
};

/**
 * Heritage Modern KPI stat card with count-up animation (respecting prefers-reduced-motion),
 * top-right tinted icon square, delta pill footer, and 4px bottom accent bar.
 */
export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  numericValue,
  formatValue,
  icon,
  deltaLabel,
  deltaVariant = 'neutral',
  helperText,
  progressPercent = 100,
  accent = 'maroon',
  onClick,
  active = false,
}) => {
  const targetNumber =
    typeof numericValue === 'number'
      ? numericValue
      : typeof value === 'number'
      ? value
      : null;

  const [displayNum, setDisplayNum] = useState<number>(targetNumber ?? 0);

  useEffect(() => {
    if (targetNumber === null) return;
    if (typeof window === 'undefined') {
      setDisplayNum(targetNumber);
      return;
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || targetNumber === 0) {
      setDisplayNum(targetNumber);
      return;
    }

    let rafId = 0;
    const duration = 550;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayNum(Math.round(targetNumber * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayNum(targetNumber);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [targetNumber]);

  const renderedValue =
    targetNumber !== null
      ? formatValue
        ? formatValue(displayNum)
        : displayNum.toLocaleString('en-IN')
      : value;

  const clampedProgress = Math.max(0, Math.min(100, progressPercent));

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group relative w-full text-left bg-white border rounded-[12px] overflow-hidden shadow-[0_1px_2px_rgba(43,26,18,0.06)] transition-colors duration-150 ease-out flex flex-col justify-between ${
        active
          ? 'border-[var(--trivena-maroon)] ring-1 ring-[var(--trivena-maroon)]/25'
          : 'border-[var(--trivena-border)] hover:border-[var(--trivena-gold)]'
      } ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[13px] font-normal text-[var(--trivena-text-muted-aa)] leading-snug">
              {label}
            </span>
            <div className="mt-1.5 text-[22px] sm:text-[28px] font-medium text-[var(--trivena-text-primary)] leading-tight tabular-nums tracking-[-0.01em] truncate">
              {renderedValue}
            </div>
          </div>

          <div
            className={`w-9 h-9 rounded-[8px] flex items-center justify-center shrink-0 ${ICON_SURFACE[accent]}`}
            aria-hidden="true"
          >
            {icon}
          </div>
        </div>

        {(deltaLabel || helperText) && (
          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
            {deltaLabel && (
              <Pill variant={deltaVariant} className="text-[11px] px-2 py-0.5">
                {deltaLabel}
              </Pill>
            )}
            {helperText && (
              <span className="text-[11px] font-normal text-[var(--trivena-text-muted-aa)] truncate">
                {helperText}
              </span>
            )}
          </div>
        )}
      </div>

      {/* 4px bottom accent progress bar */}
      <div className="h-1 w-full bg-[#f2ebe0]" aria-hidden="true">
        <div
          className={`h-full transition-all duration-300 ease-out ${ACCENT_BAR[accent]}`}
          style={{ width: `${clampedProgress}%` }}
        />
      </div>
    </Wrapper>
  );
};
