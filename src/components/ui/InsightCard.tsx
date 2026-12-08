import React from 'react';
import { Sparkles, ArrowRight, X } from 'lucide-react';

export interface InsightCardProps {
  insights: string[];
  hasData: boolean;
  onPrimaryAction: () => void;
  primaryActionLabel?: string;
  onDismiss?: () => void;
  dismissLabel?: string;
}

/**
 * Dark heritage panel (#2B1A12) with gold left border presenting plain-language AI insights.
 */
export const InsightCard: React.FC<InsightCardProps> = ({
  insights,
  hasData,
  onPrimaryAction,
  primaryActionLabel = 'Create purchase order',
  onDismiss,
  dismissLabel = 'Dismiss',
}) => {
  return (
    <section
      aria-label="AI insight"
      className="bg-[#2b1a12] border border-[#442d22] border-l-4 border-l-[var(--trivena-gold)] rounded-[12px] p-4 sm:p-5 text-[#f7f1e8] shadow-[0_1px_2px_rgba(43,26,18,0.06)]"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--trivena-gold-light)]">
            <Sparkles className="w-4 h-4 text-[var(--trivena-gold)]" aria-hidden="true" />
            <span>AI insight</span>
          </div>

          {!hasData ? (
            <p className="text-[14px] font-normal text-[#f7f1e8]/95 leading-relaxed">
              Add purchase records and AI insights will appear here.
            </p>
          ) : (
            <div className="space-y-1">
              {insights.slice(0, 2).map((line, index) => (
                <p
                  key={index}
                  className="text-[13px] sm:text-[14px] font-normal text-[#f7f1e8]/95 leading-relaxed"
                >
                  {line}
                </p>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-full bg-[var(--trivena-gold)] hover:bg-[#d8a741] text-[#2b1a12] text-[13px] font-medium transition-colors duration-150 cursor-pointer"
          >
            <span>{primaryActionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-full border border-[#e9c98a]/30 hover:bg-white/10 text-[#e9c98a] text-[13px] font-medium transition-colors duration-150 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dismissLabel}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
