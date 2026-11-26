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

export interface Column<T> {
  key: string;
  header: string;
  render?: (item: T, index: number) => React.ReactNode;
  sortable?: boolean;
  filterValue?: (item: T) => string | number;
  className?: string;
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
  pageSizeDefault?: number;
  searchPlaceholder?: string;
  quickFilterTabs?: QuickFilterTab[];
  customFilterComponent?: React.ReactNode;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  keyExtractor,
  onBulkDelete,
  onExportExcel,
  onExportCsv,
  emptyMessage = 'No records found matching your filters.',
  pageSizeDefault = 15,
  searchPlaceholder = 'Search records...',
  quickFilterTabs,
  customFilterComponent,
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
      return sortOrder === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA);
    });
  }, [filteredData, sortKey, sortOrder, columns]);

  // 4. Pagination
  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  // Handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allIds = new Set(paginatedData.map((item) => keyExtractor(item)));
      setSelectedIds(allIds);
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
    searchTerm.trim() || filterColumn !== 'all' || (quickFilterTabs && activeTabId !== 'all')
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
    paginatedData.some((item) => selectedIds.has(keyExtractor(item))) && !isAllSelected;

  const handleBulkDeleteConfirm = () => {
    if (onBulkDelete && selectedIds.size > 0) {
      onBulkDelete(Array.from(selectedIds));
      setSelectedIds(new Set());
    }
  };

  return (
    <div className="bg-white border border-[#ede4db] rounded-2xl shadow-xs overflow-hidden flex flex-col">
      {/* 1. Quick Filter Pills Bar (if provided) */}
      {quickFilterTabs && quickFilterTabs.length > 0 && (
        <div className="px-4 py-2 bg-[#fcfbf9] border-b border-[#ede4db] flex items-center gap-1.5 overflow-x-auto">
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
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? 'bg-[var(--trivena-burgundy)] text-white shadow-xs'
                    : 'bg-white border border-[#ede4db] text-[#8a7376] hover:text-[var(--trivena-burgundy)] hover:border-[var(--trivena-burgundy)]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive ? 'bg-[var(--trivena-burgundy-dark)] text-[var(--trivena-gold-light)]' : 'bg-[#f7f4ef] text-[#8a7376]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 2. Smart Compact Toolbar: Search, Column Filter, Custom Filter, Exports & Bulk Actions */}
      <div className="p-3 sm:p-3.5 bg-white border-b border-[#ede4db] flex flex-wrap gap-2.5 items-center justify-between">
        {/* Left: Search input & column picker */}
        <div className="flex items-center gap-2 flex-1 min-w-[260px] max-w-xl">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#8a7376] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={searchPlaceholder}
              className="w-full pl-8 pr-7 py-1.5 bg-[#fcfbf9] border border-[#ede4db] rounded-xl text-xs text-[#2a1519] placeholder:text-[#8a7376] focus:outline-hidden focus:border-[var(--trivena-burgundy)] transition"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8a7376] hover:text-[var(--trivena-burgundy)]"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Column filter dropdown */}
          <div className="hidden sm:flex items-center gap-1 bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-2.5 py-1.5 text-xs text-[#8a7376] shrink-0">
            <Filter className="w-3 h-3 text-[var(--trivena-burgundy)]" />
            <select
              value={filterColumn}
              onChange={(e) => {
                setFilterColumn(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-[#2a1519] font-medium outline-hidden cursor-pointer"
            >
              <option value="all">All Fields</option>
              {columns
                .filter((c) => c.key !== 'actions' && c.key !== 'status')
                .map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.header}
                  </option>
                ))}
            </select>
          </div>

          {/* Reset Filters button if any filter is active */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="flex items-center gap-1 text-[11px] font-semibold text-[var(--trivena-rose)] hover:text-[var(--trivena-burgundy)] shrink-0 px-2 py-1 rounded-lg hover:bg-[#faf4f2] transition cursor-pointer"
              title="Reset all filters"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Right side: Custom filters (if any), Bulk actions, and Export buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {customFilterComponent}

          {/* Bulk delete floating pill */}
          {onBulkDelete && selectedIds.size > 0 && (
            <div className="flex items-center gap-2 bg-[#fdf2f2] border border-[#fbd5d5] px-2.5 py-1 rounded-xl animate-fade-in shadow-2xs">
              <span className="text-xs font-bold text-[#9b1c1c]">
                {selectedIds.size} selected
              </span>
              <button
                type="button"
                onClick={() => setIsConfirmBulkOpen(true)}
                className="flex items-center gap-1 text-xs font-bold text-[var(--trivena-burgundy)] hover:text-[var(--trivena-burgundy-dark)] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          )}

          {/* Export buttons */}
          {onExportExcel && (
            <button
              type="button"
              onClick={onExportExcel}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-[#fcfbf9] border border-[#ede4db] hover:border-[var(--trivena-burgundy)] text-xs font-semibold text-[#2a1519] rounded-xl shadow-2xs transition cursor-pointer"
              title="Export to Excel"
            >
              <Download className="w-3 h-3 text-[#287447]" />
              <span className="hidden sm:inline">Excel</span>
            </button>
          )}

          {onExportCsv && (
            <button
              type="button"
              onClick={onExportCsv}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-[#fcfbf9] border border-[#ede4db] hover:border-[var(--trivena-burgundy)] text-xs font-semibold text-[#2a1519] rounded-xl shadow-2xs transition cursor-pointer"
              title="Export to CSV"
            >
              <Download className="w-3 h-3 text-[#8a7376]" />
              <span className="hidden sm:inline">CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. Table Content (Space-optimized compact row heights) */}
      <div className="overflow-x-auto min-h-[220px]">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[#faf4f2] border-b border-[#ede4db] text-[var(--trivena-burgundy)] font-bold uppercase tracking-wider select-none text-[11px]">
              <th className="py-2.5 px-3 w-10 text-center">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  ref={(input) => {
                    if (input) input.indeterminate = isSomeSelected;
                  }}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="rounded border-[#ede4db] text-[var(--trivena-burgundy)] focus:ring-[var(--trivena-burgundy)] cursor-pointer"
                  aria-label="Select all"
                />
              </th>
              <th className="py-2.5 px-2.5 w-14 text-center">No.</th>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`py-2.5 px-3.5 whitespace-nowrap ${
                    col.sortable ? 'cursor-pointer hover:text-[var(--trivena-burgundy-dark)]' : ''
                  } ${col.className || ''}`}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  <div className="flex items-center gap-1">
                    <span>{col.header}</span>
                    {col.sortable && (
                      <span className="text-[#8a7376]">
                        {sortKey === col.key ? (
                          sortOrder === 'asc' ? (
                            <ArrowUp className="w-3 h-3 text-[var(--trivena-burgundy)]" />
                          ) : (
                            <ArrowDown className="w-3 h-3 text-[var(--trivena-burgundy)]" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-40" />
                        )}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#faf4f2]">
            {paginatedData.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + 2}
                  className="py-10 text-center text-xs text-[#8a7376] font-medium"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginatedData.map((item, index) => {
                const id = keyExtractor(item);
                const isSelected = selectedIds.has(id);
                const serialNumber = (currentPage - 1) * pageSize + index + 1;

                return (
                  <tr
                    key={id}
                    className={`transition-colors hover:bg-[#faf4f2]/70 ${
                      isSelected ? 'bg-[#f8eaec]' : 'bg-white'
                    }`}
                  >
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => handleSelectRow(id, e.target.checked)}
                        className="rounded border-[#ede4db] text-[var(--trivena-burgundy)] focus:ring-[var(--trivena-burgundy)] cursor-pointer"
                        aria-label={`Select row ${serialNumber}`}
                      />
                    </td>
                    <td className="py-2.5 px-2.5 text-center font-semibold text-[#8a7376]">
                      {serialNumber}
                    </td>
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`py-2.5 px-3.5 text-[#2a1519] whitespace-nowrap ${
                          col.className || ''
                        }`}
                      >
                        {col.render ? col.render(item, serialNumber) : item[col.key] ?? '—'}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 4. Compact Pagination Footer */}
      <div className="px-4 py-2.5 bg-[#fcfbf9] border-t border-[#ede4db] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8a7376]">
        <div className="flex items-center gap-3">
          <span>
            Showing{' '}
            <strong className="text-[var(--trivena-burgundy)]">
              {sortedData.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </strong>{' '}
            to{' '}
            <strong className="text-[var(--trivena-burgundy)]">
              {Math.min(currentPage * pageSize, sortedData.length)}
            </strong>{' '}
            of <strong className="text-[var(--trivena-burgundy)]">{sortedData.length}</strong> records
          </span>

          <div className="flex items-center gap-1">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-white border border-[#ede4db] rounded px-1.5 py-0.5 text-[#2a1519] font-medium"
            >
              <option value={10}>10</option>
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        {/* Page Nav */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-1 rounded bg-white border border-[#ede4db] text-[var(--trivena-burgundy)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#faf4f2]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 font-medium text-[#2a1519]">
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
            className="p-1 rounded bg-white border border-[#ede4db] text-[var(--trivena-burgundy)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#faf4f2]"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isConfirmBulkOpen}
        onClose={() => setIsConfirmBulkOpen(false)}
        onConfirm={handleBulkDeleteConfirm}
        title="Confirm Bulk Deletion"
        message={`Are you sure you want to delete ${selectedIds.size} selected record(s)? This action cannot be undone.`}
        confirmLabel={`Delete ${selectedIds.size} Records`}
      />
    </div>
  );
}
