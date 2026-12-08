import React, { useState, useEffect } from 'react';
import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { BottomSheet } from './BottomSheet';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterField {
  id: string;
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  defaultValue?: string;
}

export interface FilterBarProps {
  fields: FilterField[];
  onReset: () => void;
  activeCount?: number;
  resultSummary?: string;
}

interface StyledSelectProps {
  field: FilterField;
  value: string;
  onChange: (value: string) => void;
}

const StyledSelect: React.FC<StyledSelectProps> = ({ field, value, onChange }) => {
  const isActive = value !== (field.defaultValue ?? '');
  return (
    <div className="space-y-1.5 min-w-0">
      <label
        htmlFor={`filter-${field.id}`}
        className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--trivena-text-muted-aa)]"
      >
        <span>{field.label}</span>
        {isActive && (
          <span
            className="w-1.5 h-1.5 rounded-full bg-[var(--trivena-gold)] inline-block"
            title="Filter active"
            aria-label="active"
          />
        )}
      </label>
      <div className="relative">
        <select
          id={`filter-${field.id}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full h-10 appearance-none rounded-[8px] border bg-white pl-3 pr-9 text-[13px] font-normal text-[var(--trivena-text-primary)] transition-colors duration-150 cursor-pointer ${
            isActive
              ? 'border-[var(--trivena-gold)] bg-[#fdfaf5]'
              : 'border-[var(--trivena-border)] hover:border-[#cbb89e]'
          }`}
        >
          {field.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="w-4 h-4 text-[var(--trivena-text-muted-aa)] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
      </div>
    </div>
  );
};

/**
 * Responsive filter card:
 * - Desktop (>= 1024px): horizontal row
 * - Tablet (640-1023px): 2-column grid
 * - Mobile (< 640px): "Filters" button opening a BottomSheet with Apply & Reset
 */
export const FilterBar: React.FC<FilterBarProps> = ({
  fields,
  onReset,
  activeCount: providedCount,
  resultSummary,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});

  const computedActiveCount =
    providedCount ??
    fields.filter((f) => f.value !== (f.defaultValue ?? '')).length;

  useEffect(() => {
    if (sheetOpen) {
      const next: Record<string, string> = {};
      fields.forEach((f) => {
        next[f.id] = f.value;
      });
      setDraftValues(next);
    }
  }, [sheetOpen, fields]);

  const handleApplySheet = () => {
    fields.forEach((f) => {
      const nextVal = draftValues[f.id];
      if (nextVal !== undefined && nextVal !== f.value) {
        f.onChange(nextVal);
      }
    });
    setSheetOpen(false);
  };

  const handleResetSheet = () => {
    onReset();
    setSheetOpen(false);
  };

  return (
    <>
      {/* Mobile compact trigger (< 640px) */}
      <div className="sm:hidden flex items-center justify-between gap-2 bg-white border border-[var(--trivena-border)] rounded-[12px] p-3 shadow-[0_1px_2px_rgba(43,26,18,0.06)]">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-[8px] border border-[var(--trivena-border)] bg-[var(--trivena-cream)]/60 text-[13px] font-medium text-[var(--trivena-text-primary)] cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 text-[var(--trivena-maroon)]" aria-hidden="true" />
          <span>Filters</span>
          {computedActiveCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fbf3e4] border border-[#ecd5ae] px-2 py-0.5 text-[11px] font-medium text-[#854f0b]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--trivena-gold)]" aria-hidden="true" />
              {computedActiveCount}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2">
          {resultSummary && (
            <span className="text-[12px] text-[var(--trivena-text-muted-aa)]">
              {resultSummary}
            </span>
          )}
          {computedActiveCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              aria-label="Reset filters"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-2.5 rounded-[8px] text-[12px] font-medium text-[var(--trivena-text-muted-aa)] hover:text-[var(--trivena-text-primary)] hover:bg-[#f7f1e8] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Tablet (2-col) and Desktop (horizontal row) */}
      <div className="hidden sm:block bg-white border border-[var(--trivena-border)] rounded-[12px] p-4 shadow-[0_1px_2px_rgba(43,26,18,0.06)]">
        <div className="grid sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] gap-3 items-end">
          {fields.map((field) => (
            <StyledSelect
              key={field.id}
              field={field}
              value={field.value}
              onChange={field.onChange}
            />
          ))}

          <div className="sm:col-span-2 lg:col-span-1 flex items-center justify-between lg:justify-end gap-2.5 pt-1 lg:pt-0">
            {computedActiveCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbf3e4] border border-[#ecd5ae] px-2.5 py-1 text-[11px] font-medium text-[#854f0b] whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--trivena-gold)]" aria-hidden="true" />
                {computedActiveCount} active
              </span>
            )}
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-[8px] text-[13px] font-medium text-[var(--trivena-text-muted-aa)] hover:text-[var(--trivena-text-primary)] hover:bg-[#f7f1e8] transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <BottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Filter records"
        subtitle="Refine dashboard metrics and stock views"
        footer={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleResetSheet}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[13px] font-medium text-[var(--trivena-text-primary)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handleApplySheet}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-[8px] bg-[var(--trivena-maroon)] hover:bg-[var(--trivena-maroon-hover)] text-[13px] font-medium text-white cursor-pointer"
            >
              Apply
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {fields.map((field) => (
            <StyledSelect
              key={field.id}
              field={field}
              value={draftValues[field.id] ?? field.value}
              onChange={(val) =>
                setDraftValues((prev) => ({ ...prev, [field.id]: val }))
              }
            />
          ))}
        </div>
      </BottomSheet>
    </>
  );
};
