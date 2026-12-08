import React from 'react';

export type PillVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral'
  | 'maroon'
  | 'gold'
  | 'dark';

export interface PillProps {
  children: React.ReactNode;
  variant?: PillVariant;
  dot?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<PillVariant, string> = {
  success: 'bg-[#eef5e6] text-[#3b6d11] border-[#d3e4bf]',
  warning: 'bg-[#fbf3e4] text-[#854f0b] border-[#ecd5ae]',
  danger: 'bg-[#fbeaea] text-[#a32d2d] border-[#efcaca]',
  neutral: 'bg-[#f7f1e8] text-[#6e5a47] border-[#e4d6c2]',
  maroon: 'bg-[#5a0e1c] text-[#e9c98a] border-[#5a0e1c]',
  gold: 'bg-[#fbf3e4] text-[#854f0b] border-[#e4d6c2]',
  dark: 'bg-[#2b1a12] text-[#e9c98a] border-[#4a3226]',
};

const DOT_CLASSES: Record<PillVariant, string> = {
  success: 'bg-[#3b6d11]',
  warning: 'bg-[#854f0b]',
  danger: 'bg-[#a32d2d]',
  neutral: 'bg-[#8a7460]',
  maroon: 'bg-[#e9c98a]',
  gold: 'bg-[#c8962e]',
  dark: 'bg-[#e9c98a]',
};

/**
 * Rounded pill badge with semantic colors and text (never color alone).
 */
export const Pill: React.FC<PillProps> = ({
  children,
  variant = 'neutral',
  dot = false,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full shrink-0 ${DOT_CLASSES[variant]}`}
          aria-hidden="true"
        />
      )}
      <span>{children}</span>
    </span>
  );
};
