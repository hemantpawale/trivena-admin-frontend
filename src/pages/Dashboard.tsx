import React, { useState, useMemo } from 'react';
import {
  Boxes,
  CheckCircle2,
  ShoppingBag,
  AlertCircle,
  Plus,
  Calendar,
  Eye,
  ArrowRight,
  Layers,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useData } from '../contexts/DataContext';
import { formatMoney, formatDate } from '../lib/formatters';
import { NavigationPage, Product } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { FilterBar, FilterField } from '../components/ui/FilterBar';
import { StatCard } from '../components/ui/StatCard';
import { InsightCard } from '../components/ui/InsightCard';
import { ChartCard } from '../components/ui/ChartCard';
import { DataTable, Column } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { Pill, PillVariant } from '../components/ui/Pill';
import { Drawer } from '../components/ui/Drawer';
import {
  StatCardSkeleton,
  ChartCardSkeleton,
  TableSkeleton,
  Skeleton,
} from '../components/ui/Skeleton';

interface DashboardProps {
  onNavigate: (page: NavigationPage) => void;
}

type DatePeriod = 'all' | '7d' | '30d' | '90d' | '12m';
type TrendRange = '7d' | '30d' | '12m';
type StockStatusFilter = 'all' | 'in_stock' | 'low' | 'out_of_stock';

interface EnrichedStockRow extends Product {
  units: number;
  statusKey: 'in_stock' | 'low' | 'out_of_stock';
  statusLabel: 'In stock' | 'Low' | 'Out of stock';
  landingCost: number;
}

const PROGRESS_PALETTE = [
  '#5a0e1c',
  '#7a1a2c',
  '#c8962e',
  '#854f0b',
  '#8a7460',
];

function isWithinDays(isoOrDate: string | undefined, days: number): boolean {
  if (!isoOrDate) return true;
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return true;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return parsed.getTime() >= cutoff;
}

const DATE_PERIOD_DAYS: Record<Exclude<DatePeriod, 'all'>, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
  '12m': 365,
};

const DATE_PILL_OPTIONS: { value: DatePeriod; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: '30d', label: 'Last 30 days' },
  { value: '7d', label: 'Last 7 days' },
];

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { products, sellingRecords, loading } = useData();

  // Filter states
  const [datePeriod, setDatePeriod] = useState<DatePeriod>('all');
  const [selectedType, setSelectedType] = useState<string>('');
  const [selectedFabric, setSelectedFabric] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<StockStatusFilter>('all');

  // Chart & UI states
  const [trendRange, setTrendRange] = useState<TrendRange>('30d');
  const [insightDismissed, setInsightDismissed] = useState(false);
  const [viewedProduct, setViewedProduct] = useState<EnrichedStockRow | null>(null);
  const [allFabricsOpen, setAllFabricsOpen] = useState(false);

  const soldCodeSet = useMemo(
    () => new Set(sellingRecords.map((s) => s.code.toUpperCase())),
    [sellingRecords]
  );

  // Count remaining available units per saree type so low stock (<= 2) can be flagged accurately
  const availableByType = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      const key = (p.product_type || 'Uncategorized').trim();
      if (!soldCodeSet.has(p.code.toUpperCase())) {
        map.set(key, (map.get(key) || 0) + 1);
      } else if (!map.has(key)) {
        map.set(key, 0);
      }
    });
    return map;
  }, [products, soldCodeSet]);

  // Unique dropdown options from real product records
  const uniqueTypes = useMemo(
    () =>
      Array.from(
        new Set(products.map((p) => p.product_type?.trim()).filter(Boolean))
      ).sort(),
    [products]
  );

  const uniqueFabrics = useMemo(
    () =>
      Array.from(
        new Set(products.map((p) => p.pattern?.trim()).filter(Boolean))
      ).sort(),
    [products]
  );

  // Enrich & filter inventory records
  const enrichedAll = useMemo<EnrichedStockRow[]>(() => {
    return products.map((p) => {
      const isSold = soldCodeSet.has(p.code.toUpperCase());
      const typeName = (p.product_type || 'Uncategorized').trim();
      const typeRemaining = availableByType.get(typeName) ?? 0;

      let statusKey: EnrichedStockRow['statusKey'] = 'in_stock';
      let statusLabel: EnrichedStockRow['statusLabel'] = 'In stock';

      if (isSold) {
        statusKey = 'out_of_stock';
        statusLabel = 'Out of stock';
      } else if (typeRemaining <= 2) {
        statusKey = 'low';
        statusLabel = 'Low';
      }

      return {
        ...p,
        units: isSold ? 0 : 1,
        statusKey,
        statusLabel,
        landingCost:
          (Number(p.purchase_price) || 0) + (Number(p.expense_snapshot) || 0),
      };
    });
  }, [products, soldCodeSet, availableByType]);

  const filteredRows = useMemo(() => {
    return enrichedAll.filter((item) => {
      if (datePeriod !== 'all' && !isWithinDays(item.created_at, DATE_PERIOD_DAYS[datePeriod])) {
        return false;
      }
      if (selectedType && item.product_type?.trim() !== selectedType) {
        return false;
      }
      if (selectedFabric && item.pattern?.trim() !== selectedFabric) {
        return false;
      }
      if (selectedStatus !== 'all' && item.statusKey !== selectedStatus) {
        return false;
      }
      return true;
    });
  }, [enrichedAll, datePeriod, selectedType, selectedFabric, selectedStatus]);

  const filteredSales = useMemo(() => {
    const allowedCodes = new Set(filteredRows.map((r) => r.code.toUpperCase()));
    return sellingRecords.filter((s) => {
      const codeMatch =
        products.length === 0 || allowedCodes.has(s.code.toUpperCase());
      const dateMatch =
        datePeriod === 'all' ||
        isWithinDays(s.sale_date || s.created_at, DATE_PERIOD_DAYS[datePeriod]);
      return codeMatch && dateMatch;
    });
  }, [filteredRows, sellingRecords, products.length, datePeriod]);

  // Core KPI metrics
  const metrics = useMemo(() => {
    const totalStock = filteredRows.length;
    const outOfStock = filteredRows.filter((r) => r.units === 0).length;
    const inStock = Math.max(0, totalStock - outOfStock);
    const soldUnits = filteredSales.length;
    const lowStockCount = filteredRows.filter((r) => r.statusKey === 'low').length;

    const inStockPct = totalStock > 0 ? Math.round((inStock / totalStock) * 100) : 0;
    const soldPct = totalStock > 0 ? Math.round((soldUnits / totalStock) * 100) : 0;
    const outPct = totalStock > 0 ? Math.round((outOfStock / totalStock) * 100) : 0;

    return {
      totalStock,
      inStock,
      soldUnits,
      outOfStock,
      lowStockCount,
      inStockPct,
      soldPct,
      outPct,
    };
  }, [filteredRows, filteredSales]);

  // Saree type distribution
  const typeDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    filteredRows.forEach((r) => {
      const key = r.product_type?.trim() || 'Other';
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    const total = filteredRows.length || 1;
    return Array.from(counts.entries())
      .map(([name, count], idx) => ({
        name,
        count,
        pct: Math.round((count / total) * 100),
        color: PROGRESS_PALETTE[idx % PROGRESS_PALETTE.length],
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [filteredRows]);

  // Fabric and weave breakdown (full list + top 5)
  const allFabrics = useMemo(() => {
    const counts = new Map<string, number>();
    filteredRows.forEach((r) => {
      const key = r.pattern?.trim() || 'Unspecified weave';
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    const total = filteredRows.length || 1;
    return Array.from(counts.entries())
      .map(([name, count], idx) => ({
        name,
        count,
        pct: Math.round((count / total) * 100),
        color: PROGRESS_PALETTE[idx % PROGRESS_PALETTE.length],
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredRows]);

  const topFabrics = useMemo(() => allFabrics.slice(0, 5), [allFabrics]);

  // Sales trend time-series from real sellingRecords & products
  const trendData = useMemo<{ label: string; sales: number; units: number }[]>(() => {
    if (filteredSales.length === 0 && filteredRows.length === 0) return [];

    const now = new Date();

    if (trendRange === '7d') {
      const buckets: { key: string; label: string; sales: number; units: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
        buckets.push({ key, label, sales: 0, units: 0 });
      }
      filteredSales.forEach((s) => {
        const dateKey = (s.sale_date || s.created_at || '').slice(0, 10);
        const match = buckets.find((b) => b.key === dateKey);
        if (match) {
          match.sales += Number(s.selling_price) || 0;
          match.units += 1;
        }
      });
      return buckets.map(({ label, sales, units }) => ({ label, sales, units }));
    }

    if (trendRange === '30d') {
      // 6 buckets of 5 days each over the last 30 days
      const buckets: { start: number; end: number; label: string; sales: number; units: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const endDate = new Date(now);
        endDate.setDate(now.getDate() - i * 5);
        endDate.setHours(23, 59, 59, 999);
        const startDate = new Date(endDate);
        startDate.setDate(endDate.getDate() - 4);
        startDate.setHours(0, 0, 0, 0);
        const label = endDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
        buckets.push({
          start: startDate.getTime(),
          end: endDate.getTime(),
          label,
          sales: 0,
          units: 0,
        });
      }
      filteredSales.forEach((s) => {
        const ts = new Date(s.sale_date || s.created_at || '').getTime();
        if (Number.isNaN(ts)) return;
        const match = buckets.find((b) => ts >= b.start && ts <= b.end);
        if (match) {
          match.sales += Number(s.selling_price) || 0;
          match.units += 1;
        }
      });
      return buckets.map(({ label, sales, units }) => ({ label, sales, units }));
    }

    // 12 months
    const buckets: { ym: string; label: string; sales: number; units: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      buckets.push({ ym, label, sales: 0, units: 0 });
    }
    filteredSales.forEach((s) => {
      const ym = (s.sale_date || s.created_at || '').slice(0, 7);
      const match = buckets.find((b) => b.ym === ym);
      if (match) {
        match.sales += Number(s.selling_price) || 0;
        match.units += 1;
      }
    });
    return buckets.map(({ label, sales, units }) => ({ label, sales, units }));
  }, [filteredSales, filteredRows.length, trendRange]);

  // Plain-language AI insights derived from live inventory & sales
  const aiInsights = useMemo(() => {
    if (products.length === 0) return [];
    const lines: string[] = [];

    const lowTypes = Array.from(availableByType.entries())
      .filter(([, count]) => count <= 2)
      .sort((a, b) => a[1] - b[1]);

    if (lowTypes.length > 0) {
      const [typeName, count] = lowTypes[0];
      lines.push(
        count === 0
          ? `${typeName} sarees are currently out of stock — consider placing a reorder with your weaver.`
          : `Low stock alert on ${typeName}: only ${count} piece${count === 1 ? '' : 's'} remaining in store.`
      );
    }

    if (sellingRecords.length > 0) {
      const salesByType = new Map<string, number>();
      sellingRecords.forEach((s) => {
        const t = s.product_type || 'Saree';
        salesByType.set(t, (salesByType.get(t) || 0) + 1);
      });
      const topSold = Array.from(salesByType.entries()).sort((a, b) => b[1] - a[1])[0];
      if (topSold) {
        const totalRev = sellingRecords.reduce(
          (sum, s) => sum + (Number(s.selling_price) || 0),
          0
        );
        lines.push(
          `${topSold[0]} leads demand with ${topSold[1]} unit${topSold[1] === 1 ? '' : 's'} sold (${formatMoney(totalRev)} total recorded revenue).`
        );
      }
    } else {
      lines.push(
        `${metrics.inStock} saree${metrics.inStock === 1 ? '' : 's'} ready for display across ${uniqueTypes.length || 1} type${uniqueTypes.length === 1 ? '' : 's'}.`
      );
    }

    return lines;
  }, [products.length, availableByType, sellingRecords, metrics.inStock, uniqueTypes.length]);

  const filterFields: FilterField[] = useMemo(
    () => [
      {
        id: 'date-period',
        label: 'Date period',
        value: datePeriod,
        defaultValue: 'all',
        onChange: (v) => setDatePeriod(v as DatePeriod),
        options: [
          { value: 'all', label: 'All dates' },
          { value: '7d', label: 'Last 7 days' },
          { value: '30d', label: 'Last 30 days' },
          { value: '90d', label: 'Last 90 days' },
          { value: '12m', label: 'Last 12 months' },
        ],
      },
      {
        id: 'saree-type',
        label: 'Saree type',
        value: selectedType,
        defaultValue: '',
        onChange: setSelectedType,
        options: [
          { value: '', label: `All types (${uniqueTypes.length})` },
          ...uniqueTypes.map((t) => ({ value: t, label: t })),
        ],
      },
      {
        id: 'fabric-weave',
        label: 'Fabric or weave',
        value: selectedFabric,
        defaultValue: '',
        onChange: setSelectedFabric,
        options: [
          { value: '', label: `All fabrics (${uniqueFabrics.length})` },
          ...uniqueFabrics.map((f) => ({ value: f, label: f })),
        ],
      },
      {
        id: 'inventory-status',
        label: 'Inventory status',
        value: selectedStatus,
        defaultValue: 'all',
        onChange: (v) => setSelectedStatus(v as StockStatusFilter),
        options: [
          { value: 'all', label: 'All statuses' },
          { value: 'in_stock', label: 'In stock' },
          { value: 'low', label: 'Low stock' },
          { value: 'out_of_stock', label: 'Out of stock' },
        ],
      },
    ],
    [datePeriod, selectedType, selectedFabric, selectedStatus, uniqueTypes, uniqueFabrics]
  );

  const resetFilters = () => {
    setDatePeriod('all');
    setSelectedType('');
    setSelectedFabric('');
    setSelectedStatus('all');
  };

  const recentStock = useMemo(() => filteredRows.slice(0, 6), [filteredRows]);

  const getStatusPillVariant = (statusKey: EnrichedStockRow['statusKey']): PillVariant => {
    if (statusKey === 'in_stock') return 'success';
    if (statusKey === 'low') return 'warning';
    return 'danger';
  };

  const recentColumns: Column<EnrichedStockRow>[] = [
    {
      key: 'code',
      header: 'Saree',
      sortable: true,
      render: (item) => (
        <div className="flex flex-col py-0.5 min-w-0">
          <span className="font-medium text-[var(--trivena-text-primary)] truncate">
            {item.code} · {item.product_type || 'Saree'}
          </span>
          <span className="text-[11px] text-[var(--trivena-text-muted-aa)] truncate">
            {[item.pattern, item.color, item.vendor].filter(Boolean).join(' · ') || 'Boutique stock'}
          </span>
        </div>
      ),
    },
    {
      key: 'units',
      header: 'Units',
      sortable: true,
      hideOnTablet: true,
      className: 'tabular-nums',
      render: (item) => (
        <span className="font-medium text-[var(--trivena-text-primary)]">
          {item.units}
        </span>
      ),
    },
    {
      key: 'statusLabel',
      header: 'Status',
      sortable: true,
      render: (item) => (
        <Pill variant={getStatusPillVariant(item.statusKey)} dot>
          {item.statusLabel}
        </Pill>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      className: 'text-right',
      render: (item) => (
        <button
          type="button"
          onClick={() => setViewedProduct(item)}
          aria-label={`View saree ${item.code}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[var(--trivena-border)] bg-white hover:border-[var(--trivena-gold)] hover:bg-[#faf6ee] text-[12px] font-medium text-[var(--trivena-text-primary)] transition-colors cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-[var(--trivena-maroon)]" aria-hidden="true" />
          <span>View</span>
        </button>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading dashboard">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-36" />
        </div>
        <Skeleton className="h-20 w-full rounded-[12px]" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>
        <Skeleton className="h-24 w-full rounded-[12px]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7">
            <ChartCardSkeleton />
          </div>
          <div className="lg:col-span-5">
            <ChartCardSkeleton />
          </div>
        </div>
        <TableSkeleton rows={5} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. Page Header */}
      <PageHeader
        title="Business overview"
        subtitle="Stock, sales and saree types, updated just now"
        actions={
          <>
            {/* Pill-style Date Range Selector */}
            <div
              className="inline-flex items-center p-1 rounded-full bg-white border border-[var(--trivena-border)] shadow-[0_1px_2px_rgba(43,26,18,0.06)]"
              role="group"
              aria-label="Quick date range"
            >
              <Calendar
                className="w-3.5 h-3.5 text-[var(--trivena-gold)] ml-2.5 mr-1 shrink-0 hidden sm:block"
                aria-hidden="true"
              />
              {DATE_PILL_OPTIONS.map((opt) => {
                const isActive = datePeriod === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDatePeriod(opt.value)}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap min-h-[34px] ${
                      isActive
                        ? 'bg-[var(--trivena-maroon)] text-[#e9c98a]'
                        : 'text-[var(--trivena-text-muted-aa)] hover:text-[var(--trivena-text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              onClick={() => onNavigate('Purchase Details')}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-[8px] bg-[var(--trivena-maroon)] hover:bg-[var(--trivena-maroon-hover)] text-white text-[13px] font-medium transition-colors duration-150 cursor-pointer shadow-[0_1px_2px_rgba(43,26,18,0.06)]"
            >
              <Plus className="w-4 h-4 text-[var(--trivena-gold-light)]" aria-hidden="true" />
              <span>Register sarees</span>
            </button>
          </>
        }
      />

      {/* 2. Filter Bar */}
      <FilterBar
        fields={filterFields}
        onReset={resetFilters}
        resultSummary={`${filteredRows.length} sarees`}
      />

      {/* 3. KPI Cards (2 cols mobile/tablet, 4 cols desktop) */}
      <section aria-label="Key inventory metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <StatCard
          label="Total stock"
          value={metrics.totalStock}
          icon={<Boxes className="w-[18px] h-[18px]" strokeWidth={1.75} />}
          deltaLabel={metrics.totalStock > 0 ? `${uniqueTypes.length} types` : 'No stock yet'}
          deltaVariant="gold"
          helperText="Registered sarees"
          progressPercent={metrics.totalStock > 0 ? 100 : 0}
          accent="maroon"
          onClick={() => setSelectedStatus('all')}
          active={selectedStatus === 'all'}
        />

        <StatCard
          label="In stock"
          value={metrics.inStock}
          icon={<CheckCircle2 className="w-[18px] h-[18px]" strokeWidth={1.75} />}
          deltaLabel={`${metrics.inStockPct}% available`}
          deltaVariant="success"
          helperText="Ready to sell"
          progressPercent={metrics.inStockPct}
          accent="success"
          onClick={() =>
            setSelectedStatus((prev) => (prev === 'in_stock' ? 'all' : 'in_stock'))
          }
          active={selectedStatus === 'in_stock'}
        />

        <StatCard
          label="Sold units"
          value={metrics.soldUnits}
          icon={<ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />}
          deltaLabel={`${metrics.soldPct}% sell-through`}
          deltaVariant="gold"
          helperText={
            filteredSales.length > 0
              ? formatMoney(
                  filteredSales.reduce((s, r) => s + (Number(r.selling_price) || 0), 0)
                )
              : 'No sales yet'
          }
          progressPercent={metrics.soldPct}
          accent="gold"
          onClick={() => onNavigate('Selling Details')}
        />

        <StatCard
          label="Out of stock"
          value={metrics.outOfStock}
          icon={<AlertCircle className="w-[18px] h-[18px]" strokeWidth={1.75} />}
          deltaLabel={
            metrics.outOfStock > 0
              ? `${metrics.outPct}% depleted`
              : metrics.lowStockCount > 0
              ? `${metrics.lowStockCount} low`
              : 'Healthy'
          }
          deltaVariant={metrics.outOfStock > 0 ? 'danger' : 'success'}
          helperText="Needs restock"
          progressPercent={metrics.outPct}
          accent="danger"
          onClick={() =>
            setSelectedStatus((prev) =>
              prev === 'out_of_stock' ? 'all' : 'out_of_stock'
            )
          }
          active={selectedStatus === 'out_of_stock'}
        />
      </section>

      {/* 4. AI Insight Card */}
      {!insightDismissed && (
        <InsightCard
          hasData={products.length > 0}
          insights={aiInsights}
          onPrimaryAction={() => onNavigate('Purchase Details')}
          primaryActionLabel="Create purchase order"
          onDismiss={() => setInsightDismissed(true)}
        />
      )}

      {/* 5. Charts Row (60/40 on desktop, stacked on tablet & mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Left: Sales trend (60% -> 7 of 12 cols) */}
        <div className="lg:col-span-7">
          <ChartCard
            title="Sales trend"
            subtitle="Selling revenue over selected period"
            ariaLabel="Sales trend area chart"
            headerAction={
              <div
                className="inline-flex items-center p-1 rounded-full bg-[var(--trivena-cream)] border border-[var(--trivena-border)]"
                role="tablist"
                aria-label="Sales trend timeframe"
              >
                {(
                  [
                    { id: '7d', label: '7 days' },
                    { id: '30d', label: '30 days' },
                    { id: '12m', label: '12 months' },
                  ] as { id: TrendRange; label: string }[]
                ).map((tab) => {
                  const active = trendRange === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTrendRange(tab.id)}
                      className={`px-3 py-1 rounded-full text-[12px] font-medium transition-colors duration-150 cursor-pointer min-h-[32px] ${
                        active
                          ? 'bg-white text-[var(--trivena-maroon)] shadow-[0_1px_2px_rgba(43,26,18,0.06)]'
                          : 'text-[var(--trivena-text-muted-aa)] hover:text-[var(--trivena-text-primary)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            }
          >
            {filteredSales.length === 0 ? (
              <EmptyState
                icon={<TrendingUp className="w-5 h-5" strokeWidth={1.75} />}
                title="No stock recorded yet"
                description="Register sarees and record sales to visualize revenue momentum over time."
                actionLabel="Register sarees"
                onAction={() => onNavigate('Purchase Details')}
                compact
              />
            ) : (
              <div
                className="h-[220px] sm:h-[260px] w-full"
                role="img"
                aria-label={`Sales trend chart for the last ${
                  trendRange === '7d'
                    ? '7 days'
                    : trendRange === '30d'
                    ? '30 days'
                    : '12 months'
                }`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={trendData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="trivenaMaroonFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#5a0e1c" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#5a0e1c" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#efe6d8" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="#6e5a47"
                      fontSize={12}
                      tickLine={false}
                      axisLine={{ stroke: '#e4d6c2' }}
                    />
                    <YAxis
                      stroke="#6e5a47"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) =>
                        v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`
                      }
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e4d6c2',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#2b1a12',
                        boxShadow: '0 1px 2px rgba(43,26,18,0.06)',
                      }}
                      formatter={(value: unknown) => [
                        formatMoney(Number(value) || 0),
                        'Sales revenue',
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="sales"
                      name="Sales revenue"
                      stroke="#5a0e1c"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#trivenaMaroonFill)"
                      dot={{ fill: '#c8962e', stroke: '#5a0e1c', strokeWidth: 1.5, r: 3 }}
                      activeDot={{ r: 5, fill: '#5a0e1c', stroke: '#e9c98a', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </ChartCard>
        </div>

        {/* Right: Saree type distribution (40% -> 5 of 12 cols) */}
        <div className="lg:col-span-5">
          <ChartCard
            title="Saree type distribution"
            subtitle="Share of stock by saree category"
            ariaLabel="Saree type distribution progress bars"
          >
            {typeDistribution.length === 0 ? (
              <EmptyState
                icon={<Layers className="w-5 h-5" strokeWidth={1.75} />}
                title="No stock recorded yet"
                description="Register sarees to see the breakdown across Banarasi, Kanjeevaram, Organza and more."
                actionLabel="Register sarees"
                onAction={() => onNavigate('Purchase Details')}
                compact
              />
            ) : (
              <div className="space-y-4">
                {typeDistribution.map((item) => (
                  <div key={item.name} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-normal text-[var(--trivena-text-primary)] truncate">
                        {item.name}
                      </span>
                      <span className="font-medium text-[var(--trivena-text-primary)] tabular-nums shrink-0">
                        {item.pct}%{' '}
                        <span className="text-[12px] font-normal text-[var(--trivena-text-muted-aa)]">
                          ({item.count})
                        </span>
                      </span>
                    </div>
                    <div
                      className="h-2.5 w-full rounded-full bg-[#f2ebe0] overflow-hidden"
                      role="progressbar"
                      aria-valuenow={item.pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${item.name}: ${item.pct}%`}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300 ease-out"
                        style={{
                          width: `${Math.max(4, item.pct)}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ChartCard>
        </div>
      </div>

      {/* 6. Fabric and Weave Breakdown Card */}
      <ChartCard
        title="Fabric and weave breakdown"
        subtitle="Top weaves and patterns across selected stock"
        ariaLabel="Fabric and weave breakdown"
        headerAction={
          allFabrics.length > 0 ? (
            <button
              type="button"
              onClick={() => setAllFabricsOpen(true)}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--trivena-maroon)] hover:text-[var(--trivena-maroon-hover)] cursor-pointer min-h-[36px] px-2 rounded-[8px] hover:bg-[#f7f1e8] transition-colors"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : undefined
        }
      >
        {topFabrics.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="w-5 h-5" strokeWidth={1.75} />}
            title="No stock recorded yet"
            description="Add sarees with weave and pattern tags to compare performance across fabrics."
            actionLabel="Register sarees"
            onAction={() => onNavigate('Purchase Details')}
            compact
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {topFabrics.map((item) => (
              <div
                key={item.name}
                className="p-3.5 rounded-[10px] border border-[var(--trivena-border)] bg-[var(--trivena-cream)]/40 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-medium text-[var(--trivena-text-primary)] truncate" title={item.name}>
                    {item.name}
                  </span>
                  <span className="font-medium text-[var(--trivena-maroon)] tabular-nums shrink-0">
                    {item.pct}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#e9dfd0] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300 ease-out"
                    style={{
                      width: `${Math.max(5, item.pct)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
                <div className="text-[11px] text-[var(--trivena-text-muted-aa)] tabular-nums">
                  {item.count} {item.count === 1 ? 'saree' : 'sarees'}
                </div>
              </div>
            ))}
          </div>
        )}
      </ChartCard>

      {/* 7. Recent Stock Table */}
      <section aria-label="Recent stock" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-[18px] font-medium text-[var(--trivena-text-primary)]">
              Recent stock
            </h2>
            <p className="text-[12px] text-[var(--trivena-text-muted-aa)] mt-0.5">
              Latest sarees registered in your boutique inventory
            </p>
          </div>
          {recentStock.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('Inventory')}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--trivena-maroon)] hover:text-[var(--trivena-maroon-hover)] cursor-pointer min-h-[36px] px-2.5 rounded-[8px] hover:bg-white transition-colors"
            >
              <span>View inventory</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <DataTable
          data={recentStock}
          columns={recentColumns}
          keyExtractor={(item) => item.id}
          hideToolbar
          hideSelection
          hidePagination
          emptyState={
            <EmptyState
              title="No stock recorded yet"
              description="Register your first saree batch via Purchase details or Excel import to populate stock."
              actionLabel="Register sarees"
              onAction={() => onNavigate('Purchase Details')}
            />
          }
          renderMobileCard={(item) => (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="text-[14px] font-medium text-[var(--trivena-text-primary)] truncate">
                  {item.code} · {item.product_type || 'Saree'}
                </div>
                <div className="text-[12px] text-[var(--trivena-text-muted-aa)] truncate">
                  {[item.pattern, item.color].filter(Boolean).join(' · ') || item.vendor || 'Boutique saree'}
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <Pill variant={getStatusPillVariant(item.statusKey)} dot>
                    {item.statusLabel}
                  </Pill>
                  <span className="text-[12px] text-[var(--trivena-text-muted-aa)] tabular-nums">
                    {item.units} {item.units === 1 ? 'unit' : 'units'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewedProduct(item)}
                aria-label={`View saree ${item.code}`}
                className="min-h-[44px] min-w-[44px] px-3 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[13px] font-medium text-[var(--trivena-text-primary)] flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Eye className="w-4 h-4 text-[var(--trivena-maroon)]" aria-hidden="true" />
                <span>View</span>
              </button>
            </div>
          )}
        />
      </section>

      {/* Saree Detail Drawer */}
      <Drawer
        isOpen={Boolean(viewedProduct)}
        onClose={() => setViewedProduct(null)}
        title={viewedProduct ? `${viewedProduct.code} · ${viewedProduct.product_type || 'Saree'}` : ''}
        subtitle={viewedProduct ? `SKU ${viewedProduct.sku || '—'}` : undefined}
        footer={
          viewedProduct && (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setViewedProduct(null);
                  onNavigate('Purchase Details');
                }}
                className="flex-1 min-h-[44px] px-4 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[13px] font-medium text-[var(--trivena-text-primary)] hover:bg-[#faf6ee] cursor-pointer"
              >
                Open in purchases
              </button>
              {viewedProduct.units > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setViewedProduct(null);
                    onNavigate('Selling Details');
                  }}
                  className="flex-1 min-h-[44px] px-4 rounded-[8px] bg-[var(--trivena-maroon)] hover:bg-[var(--trivena-maroon-hover)] text-[13px] font-medium text-white cursor-pointer"
                >
                  Record sale
                </button>
              )}
            </div>
          )
        }
      >
        {viewedProduct && (
          <div className="space-y-4 text-[13px]">
            <div className="flex items-center justify-between p-3.5 rounded-[12px] bg-[var(--trivena-cream)]/70 border border-[var(--trivena-border)]">
              <span className="text-[var(--trivena-text-muted-aa)]">Availability</span>
              <Pill variant={getStatusPillVariant(viewedProduct.statusKey)} dot>
                {viewedProduct.statusLabel} ({viewedProduct.units} unit{viewedProduct.units === 1 ? '' : 's'})
              </Pill>
            </div>

            <dl className="divide-y divide-[#f0e7da] border border-[var(--trivena-border)] rounded-[12px] bg-white">
              {[
                ['Saree code', viewedProduct.code],
                ['SKU', viewedProduct.sku || '—'],
                ['Saree type', viewedProduct.product_type || '—'],
                ['Fabric / weave', viewedProduct.pattern || '—'],
                ['Color', viewedProduct.color || '—'],
                ['Vendor', viewedProduct.vendor || '—'],
                ['City', viewedProduct.city || '—'],
                ['Purchase price', formatMoney(viewedProduct.purchase_price)],
                ['Expense snapshot', formatMoney(viewedProduct.expense_snapshot)],
                ['Landing cost', formatMoney(viewedProduct.landingCost)],
                ['Registered on', formatDate(viewedProduct.created_at)],
              ].map(([label, val]) => (
                <div key={label} className="flex items-center justify-between px-4 py-3 gap-3">
                  <dt className="text-[var(--trivena-text-muted-aa)]">{label}</dt>
                  <dd className="font-medium text-[var(--trivena-text-primary)] text-right">
                    {val}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </Drawer>

      {/* All Fabrics & Weaves Drawer */}
      <Drawer
        isOpen={allFabricsOpen}
        onClose={() => setAllFabricsOpen(false)}
        title="All fabrics and weaves"
        subtitle={`${allFabrics.length} fabric categories across ${filteredRows.length} sarees`}
      >
        <div className="space-y-3.5">
          {allFabrics.map((item) => (
            <div key={item.name} className="space-y-1.5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[var(--trivena-text-primary)]">{item.name}</span>
                <span className="font-medium text-[var(--trivena-text-primary)] tabular-nums">
                  {item.pct}% ({item.count})
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#f2ebe0] overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(4, item.pct)}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </Drawer>
    </div>
  );
};
