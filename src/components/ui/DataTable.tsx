import React, { useState, useMemo } from 'react';
import {
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Trash2,
  Download,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  RotateCcw,
} from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import { EmptyState } from './EmptyState';

export interface Column<T> {
  key: string;
  header: string;
  render?: (item: T, index: number) => React.ReactNode;
  sortable?: boolean;
  filterValue?: (item: T) => string | number;
  className?: string;
  /** Hide column on tablet (640-1023px), show on desktop (>=1024px) */
  hideOnTablet?: boolean;
}

export interface QuickFilterTab {
  id: string;
  label: string;
  count?: number;
  predicate: (item: any) => boolean;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (item: T) => string;
  onBulkDelete?: (selectedIds: string[]) => void;
  onExportExcel?: () => void;
  onExportCsv?: () => void;
  emptyMessage?: string;
  emptyTitle?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  emptyState?: React.ReactNode;
  pageSizeDefault?: number;
  searchPlaceholder?: string;
  quickFilterTabs?: QuickFilterTab[];
  customFilterComponent?: React.ReactNode;
  hideToolbar?: boolean;
  hideSelection?: boolean;
  hidePagination?: boolean;
  renderMobileCard?: (item: T, index: number) => React.ReactNode;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  keyExtractor,
  onBulkDelete,
  onExportExcel,
  onExportCsv,
  emptyMessage = 'No records found matching your filters.',
  emptyTitle = 'No stock recorded yet',
  emptyActionLabel = 'Register sarees',
  onEmptyAction,
  emptyState,
  pageSizeDefault = 15,
  searchPlaceholder = 'Search records...',
  quickFilterTabs,
  customFilterComponent,
  hideToolbar = false,
  hideSelection = false,
  hidePagination = false,
  renderMobileCard,
}: DataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterColumn, setFilterColumn] = useState<string>('all');
  const [activeTabId, setActiveTabId] = useState<string>(
    quickFilterTabs?.[0]?.id || 'all'
  );
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(pageSizeDefault);
  const [isConfirmBulkOpen, setIsConfirmBulkOpen] = useState(false);

  const showSelection = !hideSelection && Boolean(onBulkDelete || !hideToolbar);

  // 1. Quick filter tab filtering
  const tabFilteredData = useMemo(() => {
    if (!quickFilterTabs || activeTabId === 'all') return data;
    const tab = quickFilterTabs.find((t) => t.id === activeTabId);
    if (!tab) return data;
    return data.filter(tab.predicate);
  }, [data, quickFilterTabs, activeTabId]);

  // 2. Search & Column Filtering
  const filteredData = useMemo(() => {
    if (!searchTerm.trim()) return tabFilteredData;
    const term = searchTerm.toLowerCase().trim();

    return tabFilteredData.filter((item) => {
      if (filterColumn === 'all') {
        return Object.values(item).some((val) =>
          String(val ?? '')
            .toLowerCase()
            .includes(term)
        );
      } else {
        const col = columns.find((c) => c.key === filterColumn);
        if (col && col.filterValue) {
          return String(col.filterValue(item)).toLowerCase().includes(term);
        }
        return String(item[filterColumn] ?? '')
          .toLowerCase()
          .includes(term);
      }
    });
  }, [tabFilteredData, searchTerm, filterColumn, columns]);

  // 3. Sorting
  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;

    return [...filteredData].sort((a, b) => {
      let valA: any = a[sortKey];
      let valB: any = b[sortKey];

      const col = columns.find((c) => c.key === sortKey);
      if (col && col.filterValue) {
        valA = col.filterValue(a);
        valB = col.filterValue(b);
      }

      if (valA === valB) return 0;
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortOrder === 'asc' ? valA - valB : valB - valA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      return sortOrder === 'asc'
        ? strA.localeCompare(strB)
        : strB.localeCompare(strA);
    });
  }, [filteredData, sortKey, sortOrder, columns]);

  // 4. Pagination
  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const paginatedData = useMemo(() => {
    if (hidePagination) return sortedData;
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize, hidePagination]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(paginatedData.map((item) => keyExtractor(item))));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectRow = (id: string, checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) next.add(id);
    else next.delete(id);
    setSelectedIds(next);
  };

  const handleSort = (key: string) => {
    if (sortKey === key) {
      if (sortOrder === 'asc') setSortOrder('desc');
      else {
        setSortKey(null);
        setSortOrder('asc');
      }
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  const hasActiveFilters = Boolean(
    searchTerm.trim() ||
      filterColumn !== 'all' ||
      (quickFilterTabs && activeTabId !== 'all')
  );

  const resetAllFilters = () => {
    setSearchTerm('');
    setFilterColumn('all');
    if (quickFilterTabs) setActiveTabId('all');
    setCurrentPage(1);
  };

  const isAllSelected =
    paginatedData.length > 0 &&
    paginatedData.every((item) => selectedIds.has(keyExtractor(item)));
  const isSomeSelected =
    paginatedData.some((item) => selectedIds.has(keyExtractor(item))) &&
    !isAllSelected;

  const handleBulkDeleteConfirm = () => {
    if (onBulkDelete && selectedIds.size > 0) {
      onBulkDelete(Array.from(selectedIds));
      setSelectedIds(new Set());
    }
  };

  const renderEmpty = () => {
    if (emptyState) return emptyState;
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyMessage}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
        compact
      />
    );
  };

  return (
    <div className="bg-white border border-[var(--trivena-border)] rounded-[12px] shadow-[0_1px_2px_rgba(43,26,18,0.06)] overflow-hidden flex flex-col">
      {/* 1. Quick Filter Pills Bar */}
      {quickFilterTabs && quickFilterTabs.length > 0 && (
        <div className="px-4 py-2.5 bg-[var(--trivena-cream)]/50 border-b border-[var(--trivena-border)] flex items-center gap-1.5 overflow-x-auto">
          {quickFilterTabs.map((tab) => {
            const isActive = activeTabId === tab.id;
            const count =
              tab.count !== undefined
                ? tab.count
                : tab.id === 'all'
                ? data.length
                : data.filter(tab.predicate).length;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTabId(tab.id);
                  setCurrentPage(1);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer min-h-[34px] ${
                  isActive
                    ? 'bg-[var(--trivena-maroon)] text-[#e9c98a]'
                    : 'bg-white border border-[var(--trivena-border)] text-[var(--trivena-text-muted-aa)] hover:text-[var(--trivena-maroon)] hover:border-[var(--trivena-gold)]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.2 rounded-full tabular-nums ${
                    isActive
                      ? 'bg-white/15 text-[#e9c98a]'
                      : 'bg-[#f7f1e8] text-[var(--trivena-text-muted-aa)]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 2. Toolbar */}
      {!hideToolbar && (
        <div className="p-3 sm:p-4 bg-white border-b border-[var(--trivena-border)] flex flex-wrap gap-2.5 items-center justify-between">
          <div className="flex items-center gap-2 flex-1 min-w-[220px] max-w-xl">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[var(--trivena-text-muted-aa)] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full h-10 pl-9 pr-8 bg-[#fdfbf7] border border-[var(--trivena-border)] rounded-[8px] text-[13px] font-normal text-[var(--trivena-text-primary)] placeholder:text-[var(--trivena-text-muted-aa)] focus:outline-hidden focus:border-[var(--trivena-gold)] transition-colors"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--trivena-text-muted-aa)] hover:text-[var(--trivena-maroon)] p-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-1.5 h-10 bg-[#fdfbf7] border border-[var(--trivena-border)] rounded-[8px] px-2.5 text-xs text-[var(--trivena-text-muted-aa)] shrink-0">
              <Filter className="w-3.5 h-3.5 text-[var(--trivena-maroon)]" aria-hidden="true" />
              <select
                value={filterColumn}
                onChange={(e) => {
                  setFilterColumn(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter column"
                className="bg-transparent text-[var(--trivena-text-primary)] font-medium outline-hidden cursor-pointer"
              >
                <option value="all">All fields</option>
                {columns
                  .filter((c) => c.key !== 'actions' && c.key !== 'status')
                  .map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.header}
                    </option>
                  ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 h-10 px-2.5 rounded-[8px] text-xs font-medium text-[var(--trivena-danger)] hover:bg-[#fbeaea] transition-colors cursor-pointer shrink-0"
                title="Reset all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {customFilterComponent}

            {onBulkDelete && selectedIds.size > 0 && (
              <div className="flex items-center gap-2 bg-[#fbeaea] border border-[#efcaca] px-3 py-1.5 rounded-[8px]">
                <span className="text-xs font-medium text-[var(--trivena-danger)]">
                  {selectedIds.size} selected
                </span>
                <button
                  type="button"
                  onClick={() => setIsConfirmBulkOpen(true)}
                  className="flex items-center gap-1 text-xs font-medium text-[var(--trivena-danger)] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            )}

            {onExportExcel && (
              <button
                type="button"
                onClick={onExportExcel}
                className="inline-flex items-center gap-1.5 h-10 px-3 bg-white border border-[var(--trivena-border)] hover:border-[var(--trivena-gold)] text-xs font-medium text-[var(--trivena-text-primary)] rounded-[8px] transition-colors cursor-pointer"
                title="Export to Excel"
              >
                <Download className="w-3.5 h-3.5 text-[var(--trivena-success)]" aria-hidden="true" />
                <span className="hidden sm:inline">Excel</span>
              </button>
            )}

            {onExportCsv && (
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 h-10 px-3 bg-white border border-[var(--trivena-border)] hover:border-[var(--trivena-gold)] text-xs font-medium text-[var(--trivena-text-primary)] rounded-[8px] transition-colors cursor-pointer"
                title="Export to CSV"
              >
                <Download className="w-3.5 h-3.5 text-[var(--trivena-text-muted-aa)]" aria-hidden="true" />
                <span className="hidden sm:inline">CSV</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. Mobile Stacked Cards (< 640px) */}
      <div className="sm:hidden">
        {paginatedData.length === 0 ? (
          renderEmpty()
        ) : (
          <div className="divide-y divide-[var(--trivena-border)]">
            {paginatedData.map((item, index) => {
              const id = keyExtractor(item);
              const serialNumber = (currentPage - 1) * pageSize + index + 1;
              if (renderMobileCard) {
                return (
                  <div key={id} className="p-3.5 hover:bg-[#faf6ee]/70 transition-colors">
                    {renderMobileCard(item, serialNumber)}
                  </div>
                );
              }
              return (
                <div key={id} className="p-3.5 space-y-2 bg-white">
                  {columns.map((col) => (
                    <div
                      key={col.key}
                      className="flex items-center justify-between gap-3 text-[13px]"
                    >
                      <span className="text-[12px] text-[var(--trivena-text-muted-aa)] shrink-0">
                        {col.header}
                      </span>
                      <div className="text-right font-normal text-[var(--trivena-text-primary)] min-w-0 truncate">
                        {col.render ? col.render(item, serialNumber) : item[col.key] ?? '—'}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Tablet & Desktop Table (>= 640px) */}
      <div className="hidden sm:block overflow-x-auto">
        {paginatedData.length === 0 ? (
          renderEmpty()
        ) : (
          <table className="w-full text-left text-[13px] border-collapse">
            <thead className="sticky top-0 z-10 bg-[#f7f1e8] border-b border-[var(--trivena-border)]">
              <tr className="text-[var(--trivena-text-muted-aa)] font-medium text-[12px] select-none">
                {showSelection && (
                  <>
                    <th className="py-3 px-3 w-10 text-center font-medium">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        ref={(input) => {
                          if (input) input.indeterminate = isSomeSelected;
                        }}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        className="rounded border-[var(--trivena-border)] text-[var(--trivena-maroon)] focus:ring-[var(--trivena-gold)] cursor-pointer"
                        aria-label="Select all"
                      />
                    </th>
                    <th className="py-3 px-2.5 w-12 text-center font-medium">No.</th>
                  </>
                )}
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`py-3 px-4 whitespace-nowrap font-medium ${
                      col.hideOnTablet ? 'hidden lg:table-cell' : ''
                    } ${col.sortable ? 'cursor-pointer hover:text-[var(--trivena-text-primary)]' : ''} ${
                      col.className || ''
                    }`}
                    onClick={() => col.sortable && handleSort(col.key)}
                  >
                    <div className="inline-flex items-center gap-1">
                      <span>{col.header}</span>
                      {col.sortable && (
                        <span className="text-[var(--trivena-text-muted-aa)]" aria-hidden="true">
                          {sortKey === col.key ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 text-[var(--trivena-maroon)]" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 text-[var(--trivena-maroon)]" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0e7da]">
              {paginatedData.map((item, index) => {
                const id = keyExtractor(item);
                const isSelected = selectedIds.has(id);
                const serialNumber = (currentPage - 1) * pageSize + index + 1;

                return (
                  <tr
                    key={id}
                    className={`h-12 transition-colors duration-150 hover:bg-[#faf6ee] ${
                      isSelected ? 'bg-[#f7f1e8]' : 'bg-white'
                    }`}
                  >
                    {showSelection && (
                      <>
                        <td className="px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => handleSelectRow(id, e.target.checked)}
                            className="rounded border-[var(--trivena-border)] text-[var(--trivena-maroon)] focus:ring-[var(--trivena-gold)] cursor-pointer"
                            aria-label={`Select row ${serialNumber}`}
                          />
                        </td>
                        <td className="px-2.5 text-center text-[var(--trivena-text-muted-aa)] tabular-nums">
                          {serialNumber}
                        </td>
                      </>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-2 text-[var(--trivena-text-primary)] whitespace-nowrap ${
                          col.hideOnTablet ? 'hidden lg:table-cell' : ''
                        } ${col.className || ''}`}
                      >
                        {col.render ? col.render(item, serialNumber) : item[col.key] ?? '—'}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* 5. Pagination Footer */}
      {!hidePagination && sortedData.length > 0 && (
        <div className="px-4 py-3 bg-[var(--trivena-cream)]/40 border-t border-[var(--trivena-border)] flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-[var(--trivena-text-muted-aa)]">
          <div className="flex items-center gap-3 flex-wrap">
            <span>
              Showing{' '}
              <span className="font-medium text-[var(--trivena-text-primary)] tabular-nums">
                {(currentPage - 1) * pageSize + 1}
              </span>{' '}
              to{' '}
              <span className="font-medium text-[var(--trivena-text-primary)] tabular-nums">
                {Math.min(currentPage * pageSize, sortedData.length)}
              </span>{' '}
              of{' '}
              <span className="font-medium text-[var(--trivena-text-primary)] tabular-nums">
                {sortedData.length}
              </span>{' '}
              records
            </span>

            <div className="flex items-center gap-1.5">
              <label htmlFor="table-rows-per-page">Rows:</label>
              <select
                id="table-rows-per-page"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-white border border-[var(--trivena-border)] rounded-[6px] px-2 py-1 text-[var(--trivena-text-primary)] font-medium cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              aria-label="Previous page"
              className="w-9 h-9 rounded-[8px] flex items-center justify-center bg-white border border-[var(--trivena-border)] text-[var(--trivena-text-primary)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#f7f1e8] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 font-medium text-[var(--trivena-text-primary)] tabular-nums">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              aria-label="Next page"
              className="w-9 h-9 rounded-[8px] flex items-center justify-center bg-white border border-[var(--trivena-border)] text-[var(--trivena-text-primary)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#f7f1e8] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={isConfirmBulkOpen}
        onClose={() => setIsConfirmBulkOpen(false)}
        onConfirm={handleBulkDeleteConfirm}
        title="Confirm bulk deletion"
        message={`Are you sure you want to delete ${selectedIds.size} selected record(s)? This action cannot be undone.`}
        confirmLabel={`Delete ${selectedIds.size} records`}
      />
    </div>
  );
}
