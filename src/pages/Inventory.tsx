import React, { useState, useMemo } from 'react';
import {
  Boxes,
  CheckCircle2,
  ShoppingBag,
  AlertCircle,
  Eye,
  Plus,
  Download,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { NavigationPage, Product } from '../types';
import { calculatePricing } from '../lib/calculations';
import { formatMoney, formatTagPrice, formatDate } from '../lib/formatters';
import { exportProductsToExcel } from '../lib/excel';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/ui/StatCard';
import { FilterBar, FilterField } from '../components/ui/FilterBar';
import { DataTable, Column, QuickFilterTab } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { Pill, PillVariant } from '../components/ui/Pill';
import { Drawer } from '../components/ui/Drawer';

interface InventoryProps {
  onNavigate?: (page: NavigationPage) => void;
}

interface InventoryRow extends Product {
  units: number;
  statusKey: 'in_stock' | 'low' | 'out_of_stock';
  statusLabel: 'In stock' | 'Low' | 'Out of stock';
  landingCost: number;
  tagPrice: number;
}

export const Inventory: React.FC<InventoryProps> = ({ onNavigate }) => {
  const { products, sellingRecords, masterDefaults } = useData();

  const [selectedVendor, setSelectedVendor] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedFabric, setSelectedFabric] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'in_stock' | 'low' | 'out_of_stock'>('all');
  const [viewedItem, setViewedItem] = useState<InventoryRow | null>(null);

  const soldCodeSet = useMemo(
    () => new Set(sellingRecords.map((s) => s.code.toUpperCase())),
    [sellingRecords]
  );

  const availableByType = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      const key = (p.product_type || 'Saree').trim();
      if (!soldCodeSet.has(p.code.toUpperCase())) {
        map.set(key, (map.get(key) || 0) + 1);
      } else if (!map.has(key)) {
        map.set(key, 0);
      }
    });
    return map;
  }, [products, soldCodeSet]);

  const enriched = useMemo<InventoryRow[]>(() => {
    return products.map((p) => {
      const isSold = soldCodeSet.has(p.code.toUpperCase());
      const typeRemaining = availableByType.get((p.product_type || 'Saree').trim()) ?? 0;

      let statusKey: InventoryRow['statusKey'] = 'in_stock';
      let statusLabel: InventoryRow['statusLabel'] = 'In stock';
      if (isSold) {
        statusKey = 'out_of_stock';
        statusLabel = 'Out of stock';
      } else if (typeRemaining <= 2) {
        statusKey = 'low';
        statusLabel = 'Low';
      }

      const calc = calculatePricing(
        {
          purchase_price: p.purchase_price,
          expense_snapshot: p.expense_snapshot,
          margin_percent: masterDefaults.defaultMargin || 95,
        },
        masterDefaults.defaultMargin || 95,
        masterDefaults.defaultExpenses || 260
      );

      return {
        ...p,
        units: isSold ? 0 : 1,
        statusKey,
        statusLabel,
        landingCost: (Number(p.purchase_price) || 0) + (Number(p.expense_snapshot) || 0),
        tagPrice: calc.tag_price,
      };
    });
  }, [products, soldCodeSet, availableByType, masterDefaults]);

  const uniqueVendors = useMemo(
    () => Array.from(new Set(products.map((p) => p.vendor?.trim()).filter(Boolean))).sort(),
    [products]
  );
  const uniqueTypes = useMemo(
    () => Array.from(new Set(products.map((p) => p.product_type?.trim()).filter(Boolean))).sort(),
    [products]
  );
  const uniqueFabrics = useMemo(
    () => Array.from(new Set(products.map((p) => p.pattern?.trim()).filter(Boolean))).sort(),
    [products]
  );

  const filtered = useMemo(() => {
    return enriched.filter((item) => {
      if (selectedVendor && item.vendor?.trim() !== selectedVendor) return false;
      if (selectedType && item.product_type?.trim() !== selectedType) return false;
      if (selectedFabric && item.pattern?.trim() !== selectedFabric) return false;
      if (selectedStatus !== 'all' && item.statusKey !== selectedStatus) return false;
      return true;
    });
  }, [enriched, selectedVendor, selectedType, selectedFabric, selectedStatus]);

  const inStockCount = useMemo(
    () => enriched.filter((i) => i.units > 0).length,
    [enriched]
  );
  const outCount = useMemo(
    () => enriched.filter((i) => i.units === 0).length,
    [enriched]
  );
  const totalStockValue = useMemo(
    () => enriched.filter((i) => i.units > 0).reduce((s, i) => s + i.landingCost, 0),
    [enriched]
  );

  const filterFields: FilterField[] = [
    {
      id: 'inv-vendor',
      label: 'Vendor',
      value: selectedVendor,
      defaultValue: '',
      onChange: setSelectedVendor,
      options: [
        { value: '', label: `All vendors (${uniqueVendors.length})` },
        ...uniqueVendors.map((v) => ({ value: v, label: v })),
      ],
    },
    {
      id: 'inv-type',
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
      id: 'inv-fabric',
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
      id: 'inv-status',
      label: 'Inventory status',
      value: selectedStatus,
      defaultValue: 'all',
      onChange: (v) => setSelectedStatus(v as any),
      options: [
        { value: 'all', label: 'All statuses' },
        { value: 'in_stock', label: 'In stock' },
        { value: 'low', label: 'Low stock' },
        { value: 'out_of_stock', label: 'Out of stock' },
      ],
    },
  ];

  const resetFilters = () => {
    setSelectedVendor('');
    setSelectedType('');
    setSelectedFabric('');
    setSelectedStatus('all');
  };

  const quickTabs: QuickFilterTab[] = [
    { id: 'all', label: 'All stock', count: enriched.length, predicate: () => true },
    {
      id: 'in_stock',
      label: 'In stock',
      count: inStockCount,
      predicate: (r: InventoryRow) => r.units > 0,
    },
    {
      id: 'out_of_stock',
      label: 'Out of stock',
      count: outCount,
      predicate: (r: InventoryRow) => r.units === 0,
    },
  ];

  const getPillVariant = (k: InventoryRow['statusKey']): PillVariant =>
    k === 'in_stock' ? 'success' : k === 'low' ? 'warning' : 'danger';

  const columns: Column<InventoryRow>[] = [
    {
      key: 'code',
      header: 'Saree',
      sortable: true,
      render: (item) => (
        <div className="flex flex-col py-0.5 min-w-0">
          <span className="font-medium text-[var(--trivena-text-primary)]">
            {item.code} · {item.product_type || 'Saree'}
          </span>
          <span className="text-[11px] text-[var(--trivena-text-muted-aa)]">
            {[item.pattern, item.color].filter(Boolean).join(' · ') || '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'vendor',
      header: 'Vendor',
      sortable: true,
      hideOnTablet: true,
    },
    {
      key: 'landingCost',
      header: 'Landing cost',
      sortable: true,
      className: 'tabular-nums',
      render: (item) => formatMoney(item.landingCost),
    },
    {
      key: 'tagPrice',
      header: 'Tag price',
      sortable: true,
      hideOnTablet: true,
      className: 'tabular-nums',
      render: (item) => formatTagPrice(item.tagPrice),
    },
    {
      key: 'units',
      header: 'Units',
      sortable: true,
      className: 'tabular-nums',
      render: (item) => <span className="font-medium">{item.units}</span>,
    },
    {
      key: 'statusLabel',
      header: 'Status',
      sortable: true,
      render: (item) => (
        <Pill variant={getPillVariant(item.statusKey)} dot>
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
          onClick={() => setViewedItem(item)}
          aria-label={`View saree ${item.code}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[var(--trivena-border)] bg-white hover:border-[var(--trivena-gold)] text-[12px] font-medium text-[var(--trivena-text-primary)] transition-colors cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-[var(--trivena-maroon)]" aria-hidden="true" />
          <span>View</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Sales and finance"
        title="Inventory management"
        subtitle="Real-time saree stock levels, landed cost valuation, and availability"
        actions={
          <>
            <button
              type="button"
              onClick={() => exportProductsToExcel(products)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-[8px] border border-[var(--trivena-border)] bg-white hover:border-[var(--trivena-gold)] text-[13px] font-medium text-[var(--trivena-text-primary)] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[var(--trivena-text-muted-aa)]" aria-hidden="true" />
              <span>Export Excel</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('Purchase Details')}
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-[8px] bg-[var(--trivena-maroon)] hover:bg-[var(--trivena-maroon-hover)] text-white text-[13px] font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[var(--trivena-gold-light)]" aria-hidden="true" />
              <span>Register sarees</span>
            </button>
          </>
        }
      />

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <StatCard
          label="Total sarees"
          value={enriched.length}
          icon={<Boxes className="w-[18px] h-[18px]" strokeWidth={1.75} />}
          deltaLabel={`${uniqueTypes.length} types`}
          deltaVariant="gold"
          accent="maroon"
        />
        <StatCard
          label="In stock"
          value={inStockCount}
          icon={<CheckCircle2 className="w-[18px] h-[18px]" strokeWidth={1.75} />}
          deltaLabel={
            enriched.length > 0
              ? `${Math.round((inStockCount / enriched.length) * 100)}% available`
              : '0% available'
          }
          deltaVariant="success"
          progressPercent={enriched.length > 0 ? (inStockCount / enriched.length) * 100 : 0}
          accent="success"
        />
        <StatCard
          label="Available cost value"
          value={formatMoney(totalStockValue)}
          icon={<ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />}
          deltaLabel="Landed cost"
          deltaVariant="gold"
          accent="gold"
        />
        <StatCard
          label="Out of stock"
          value={outCount}
          icon={<AlertCircle className="w-[18px] h-[18px]" strokeWidth={1.75} />}
          deltaLabel={outCount > 0 ? 'Depleted' : 'All stocked'}
          deltaVariant={outCount > 0 ? 'danger' : 'success'}
          progressPercent={enriched.length > 0 ? (outCount / enriched.length) * 100 : 0}
          accent="danger"
        />
      </div>

      <FilterBar
        fields={filterFields}
        onReset={resetFilters}
        resultSummary={`${filtered.length} sarees`}
      />

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(item) => item.id}
        quickFilterTabs={quickTabs}
        hideSelection
        searchPlaceholder="Search saree code, SKU, fabric or vendor..."
        emptyState={
          <EmptyState
            title="No stock recorded yet"
            description="Register your first saree purchases to monitor stock availability and landed margins."
            actionLabel="Register sarees"
            onAction={() => onNavigate?.('Purchase Details')}
          />
        }
        renderMobileCard={(item) => (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="text-[14px] font-medium text-[var(--trivena-text-primary)] truncate">
                {item.code} · {item.product_type || 'Saree'}
              </div>
              <div className="text-[12px] text-[var(--trivena-text-muted-aa)] truncate">
                {formatMoney(item.landingCost)} landing · Tag {formatTagPrice(item.tagPrice)}
              </div>
              <Pill variant={getPillVariant(item.statusKey)} dot>
                {item.statusLabel}
              </Pill>
            </div>
            <button
              type="button"
              onClick={() => setViewedItem(item)}
              aria-label={`View saree ${item.code}`}
              className="min-h-[44px] px-3 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[13px] font-medium text-[var(--trivena-text-primary)] flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-[var(--trivena-maroon)]" />
              <span>View</span>
            </button>
          </div>
        )}
      />

      <Drawer
        isOpen={Boolean(viewedItem)}
        onClose={() => setViewedItem(null)}
        title={viewedItem ? `${viewedItem.code} · ${viewedItem.product_type}` : ''}
        subtitle={viewedItem ? `SKU ${viewedItem.sku || '—'}` : undefined}
      >
        {viewedItem && (
          <dl className="divide-y divide-[#f0e7da] border border-[var(--trivena-border)] rounded-[12px] bg-white text-[13px]">
            {[
              ['Status', viewedItem.statusLabel],
              ['Available units', String(viewedItem.units)],
              ['Saree type', viewedItem.product_type || '—'],
              ['Fabric / weave', viewedItem.pattern || '—'],
              ['Color', viewedItem.color || '—'],
              ['Vendor', viewedItem.vendor || '—'],
              ['Purchase price', formatMoney(viewedItem.purchase_price)],
              ['Expense snapshot', formatMoney(viewedItem.expense_snapshot)],
              ['Landing cost', formatMoney(viewedItem.landingCost)],
              ['Suggested tag price', formatTagPrice(viewedItem.tagPrice)],
              ['Added on', formatDate(viewedItem.created_at)],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between px-4 py-3 gap-3">
                <dt className="text-[var(--trivena-text-muted-aa)]">{k}</dt>
                <dd className="font-medium text-[var(--trivena-text-primary)] text-right">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </Drawer>
    </div>
  );
};
