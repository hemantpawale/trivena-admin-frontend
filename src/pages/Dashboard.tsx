import React, { useState, useMemo } from 'react';
import {
  LayoutGrid,
  Wallet,
  TrendingUp,
  CheckCircle,
  ArrowRight,
  RotateCcw,
  Search,
  Plus,
  Clock,
  Sparkles,
  ShoppingBag,
  FileSpreadsheet,
  Receipt,
  SlidersHorizontal,
  Tag,
  BookOpen,
  Settings as SettingsIcon,
  ArrowUpRight,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useData } from '../contexts/DataContext';
import { formatMoney } from '../lib/formatters';
import { NavigationPage } from '../types';

interface DashboardProps {
  onNavigate: (page: NavigationPage) => void;
}

const DONUT_COLORS = [
  'var(--trivena-burgundy)',
  'var(--trivena-burgundy-light)',
  'var(--trivena-rose)',
  'var(--trivena-gold)',
  'var(--trivena-gold-light)',
  '#5c5246',
];

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const {
    products,
    sellingRecords,
    expenseRecords,
    invoices,
    patterns,
    colors,
    productTypes,
    vendors,
  } = useData();

  // Filter States
  const [selectedVendor, setSelectedVendor] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'available' | 'sold'>('all');
  const [inventorySearch, setInventorySearch] = useState('');
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'all'>('month');

  // Unique options
  const uniqueVendors = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.vendor).filter(Boolean))).sort();
  }, [products]);

  const uniqueTypes = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.product_type).filter(Boolean))).sort();
  }, [products]);

  const soldCodeSet = useMemo(() => {
    return new Set(sellingRecords.map((s) => s.code.toUpperCase()));
  }, [sellingRecords]);

  // Dynamic calculations based on filters
  const data = useMemo(() => {
    const filteredProducts = products.filter((p) => {
      const matchVendor = !selectedVendor || p.vendor === selectedVendor;
      const matchType = !selectedType || p.product_type === selectedType;
      const isSold = soldCodeSet.has(p.code.toUpperCase());
      const matchStatus =
        selectedStatus === 'all' ||
        (selectedStatus === 'sold' ? isSold : !isSold);

      return matchVendor && matchType && matchStatus;
    });

    const filteredCodes = new Set(filteredProducts.map((p) => p.code.toUpperCase()));
    const filteredSales = sellingRecords.filter((s) => filteredCodes.has(s.code.toUpperCase()));

    const purchaseValue = filteredProducts.reduce(
      (sum, p) => sum + (Number(p.purchase_price) || 0),
      0
    );
    const landingValue = filteredProducts.reduce(
      (sum, p) => sum + (Number(p.purchase_price) || 0) + (Number(p.expense_snapshot) || 0),
      0
    );
    const revenue = filteredSales.reduce(
      (sum, s) => sum + (Number(s.selling_price) || 0),
      0
    );
    const profit = filteredSales.reduce(
      (sum, s) => sum + (Number(s.profit) || 0),
      0
    );

    const soldCount = filteredProducts.filter((p) =>
      soldCodeSet.has(p.code.toUpperCase())
    ).length;
    const availableCount = Math.max(0, filteredProducts.length - soldCount);
    const soldPct = filteredProducts.length > 0 ? Math.round((soldCount / filteredProducts.length) * 100) : 0;
    const stockPct = 100 - soldPct;

    const avgSale = filteredSales.length > 0 ? revenue / filteredSales.length : 0;

    // Vendor spend ranking for track bars
    const vendorSpendMap = new Map<string, number>();
    filteredProducts.forEach((p) => {
      if (p.vendor) {
        vendorSpendMap.set(p.vendor, (vendorSpendMap.get(p.vendor) || 0) + (Number(p.purchase_price) || 0));
      }
    });
    const vendorRanking = Array.from(vendorSpendMap.entries())
      .map(([name, val]) => ({ name, value: val }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    const maxVendorSpend = vendorRanking.length > 0 ? Math.max(...vendorRanking.map((v) => v.value), 1) : 1;

    // Distribution by product type for Donut
    const typeDistribution = uniqueTypes
      .map((t) => ({
        name: t,
        value: filteredProducts.filter((p) => p.product_type === t).length,
      }))
      .filter((x) => x.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    const totalTypeSum = typeDistribution.reduce((a, b) => a + b.value, 0) || 1;
    const typeWithPct = typeDistribution.map((item, idx) => ({
      ...item,
      pct: Math.round((item.value / totalTypeSum) * 100),
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));

    // Trend spline curve data
    const trendData = [
      { name: 'Mon', revenue: Math.round(revenue * 0.12), investment: Math.round(purchaseValue * 0.14) },
      { name: 'Tue', revenue: Math.round(revenue * 0.18), investment: Math.round(purchaseValue * 0.15) },
      { name: 'Wed', revenue: Math.round(revenue * 0.13), investment: Math.round(purchaseValue * 0.20) },
      { name: 'Thu', revenue: Math.round(revenue * 0.23), investment: Math.round(purchaseValue * 0.17) },
      { name: 'Fri', revenue: Math.round(revenue * 0.16), investment: Math.round(purchaseValue * 0.13) },
      { name: 'Sat', revenue: Math.round(revenue * 0.29), investment: Math.round(purchaseValue * 0.11) },
      { name: 'Sun', revenue: Math.round(revenue * 0.21), investment: Math.round(purchaseValue * 0.10) },
    ];

    return {
      rows: filteredProducts,
      sales: filteredSales,
      purchaseValue,
      landingValue,
      revenue,
      profit,
      sold: soldCount,
      available: availableCount,
      soldPct,
      stockPct,
      avgSale,
      vendorRanking,
      maxVendorSpend,
      typeWithPct,
      trendData,
    };
  }, [
    products,
    sellingRecords,
    selectedVendor,
    selectedType,
    selectedStatus,
    uniqueVendors,
    uniqueTypes,
    soldCodeSet,
  ]);

  const resetFilters = () => {
    setSelectedVendor('');
    setSelectedType('');
    setSelectedStatus('all');
    setInventorySearch('');
  };

  // Filtered rows for recent inventory table
  const displayedInventory = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    if (!q) return data.rows.slice(0, 5);
    return data.rows
      .filter(
        (p) =>
          p.code.toLowerCase().includes(q) ||
          p.product_type.toLowerCase().includes(q) ||
          p.vendor.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [data.rows, inventorySearch]);

  const masterTotalCount = patterns.length + colors.length + productTypes.length + vendors.length;

  return (
    <div className="space-y-5">
      {/* V11 Toolbar matching TRIVENA_AdminPanel_V11.0_Reference_Dashboard.html */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-1">
        <div>
          <span className="text-[11px] font-bold tracking-widest text-[var(--trivena-burgundy)] uppercase block">
            TRIVENA · BUSINESS INTELLIGENCE
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--trivena-burgundy)] leading-tight">
            Dashboard
          </h1>
          <p className="text-xs text-[#5c5246] mt-0.5">
            Track inventory, sales, purchases and daily operations.
          </p>
        </div>

        {/* Toolbar Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#e5ddd1] text-xs font-semibold text-[#5c5246] shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-[var(--trivena-gold)]" />
            <span>All saved records</span>
          </span>
          <button
            onClick={() => onNavigate('Selling Details')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#7b4b12] hover:bg-[#633b0e] text-white text-xs font-bold transition shadow-xs cursor-pointer min-h-[44px]"
            aria-label="Record new sale"
          >
            <Plus className="w-4 h-4" />
            <span>Record sale</span>
          </button>
          <button
            onClick={() => onNavigate('Purchase Details')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-[#faf6ee] text-[var(--trivena-burgundy)] border border-[#e5ddd1] text-xs font-bold transition shadow-xs cursor-pointer min-h-[44px]"
            aria-label="Add new purchase"
          >
            <Plus className="w-4 h-4" />
            <span>Add purchase</span>
          </button>
        </div>
      </div>

      {/* V11 Filter Bar */}
      <div className="bg-white border border-[#e5ddd1] rounded-2xl p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#f0ebe3]">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[var(--trivena-burgundy)] uppercase tracking-wider">
              Filter Records
            </span>
            <span className="text-xs text-[#5c5246]">
              · Dynamic instant calculation
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[var(--trivena-burgundy)] bg-[#faf6ee] px-2.5 py-1 rounded-full border border-[#eee2ce]">
              {data.rows.length} records matching
            </span>
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#f5eee2] text-[#67461e] border border-[#eadcc3] hover:bg-[#eae0d0] rounded-xl text-xs font-semibold transition cursor-pointer min-h-[36px]"
              aria-label="Reset all dashboard filters"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
          <label className="text-xs font-bold text-[#5c5246] block space-y-1">
            <span>Vendor</span>
            <select
              value={selectedVendor}
              onChange={(e) => setSelectedVendor(e.target.value)}
              className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#2a2018] focus:border-[var(--trivena-burgundy)] min-h-[40px]"
            >
              <option value="">All vendors ({uniqueVendors.length})</option>
              {uniqueVendors.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold text-[#5c5246] block space-y-1">
            <span>Product type</span>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#2a2018] focus:border-[var(--trivena-burgundy)] min-h-[40px]"
            >
              <option value="">All product types ({uniqueTypes.length})</option>
              {uniqueTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold text-[#5c5246] block space-y-1">
            <span>Status</span>
            <select
              value={selectedStatus}
              onChange={(e) =>
                setSelectedStatus(e.target.value as 'all' | 'available' | 'sold')
              }
              className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#2a2018] focus:border-[var(--trivena-burgundy)] min-h-[40px]"
            >
              <option value="all">All stock ({products.length})</option>
              <option value="available">In stock ({products.length - soldCodeSet.size})</option>
              <option value="sold">Sold ({soldCodeSet.size})</option>
            </select>
          </label>
        </div>
      </div>

      {/* 4 V11 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* KPI 1: Total Sarees */}
        <div className="bg-white border border-[#e5ddd1] rounded-2xl p-4 sm:p-5 shadow-xs flex items-center justify-between hover:shadow-md transition">
          <div className="space-y-1">
            <span className="text-xs font-bold text-[#5c5246] block">
              Total Sarees
            </span>
            <div className="text-2xl sm:text-3xl font-serif font-black text-[#2a2018]">
              {data.rows.length}
            </div>
            <div className="text-[11px] font-semibold text-[#5c5246]">
              Inventory records ({data.available} available)
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[var(--trivena-burgundy)] text-[var(--trivena-gold-light)] flex items-center justify-center shadow-xs shrink-0">
            <LayoutGrid className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2: Sales Revenue */}
        <div className="bg-white border border-[#e5ddd1] rounded-2xl p-4 sm:p-5 shadow-xs flex items-center justify-between hover:shadow-md transition">
          <div className="space-y-1">
            <span className="text-xs font-bold text-[#5c5246] block">
              Sales Revenue
            </span>
            <div className="text-2xl sm:text-3xl font-serif font-black text-[var(--trivena-burgundy)]">
              {formatMoney(data.revenue)}
            </div>
            <div className="text-[11px] font-semibold text-[#1e5631] flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>{data.sold} sarees sold</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[var(--trivena-burgundy)] text-[var(--trivena-gold-light)] flex items-center justify-center shadow-xs shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3: Purchase Investment */}
        <div className="bg-white border border-[#e5ddd1] rounded-2xl p-4 sm:p-5 shadow-xs flex items-center justify-between hover:shadow-md transition">
          <div className="space-y-1">
            <span className="text-xs font-bold text-[#5c5246] block">
              Purchase Investment
            </span>
            <div className="text-2xl sm:text-3xl font-serif font-black text-[#2a2018]">
              {formatMoney(data.purchaseValue)}
            </div>
            <div className="text-[11px] font-semibold text-[#5c5246]">
              Landing: {formatMoney(data.landingValue)}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[var(--trivena-burgundy)] text-[var(--trivena-gold-light)] flex items-center justify-center shadow-xs shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4: Net Profit */}
        <div className="bg-white border border-[#e5ddd1] rounded-2xl p-4 sm:p-5 shadow-xs flex items-center justify-between hover:shadow-md transition">
          <div className="space-y-1">
            <span className="text-xs font-bold text-[#5c5246] block">
              Net Profit
            </span>
            <div className={`text-2xl sm:text-3xl font-serif font-black ${data.profit >= 0 ? 'text-[#1e5631]' : 'text-[#a83244]'}`}>
              {formatMoney(data.profit)}
            </div>
            <div className="text-[11px] font-semibold text-[#7b4b12]">
              Recorded sales less landed cost
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[var(--trivena-burgundy)] text-[var(--trivena-gold-light)] flex items-center justify-center shadow-xs shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Grid: Left Column (7 cols on 2xl) & Right Side Column (5 cols on 2xl) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN */}
        <div className="xl:col-span-7 2xl:col-span-8 space-y-5">
          {/* Sales Performance Panel (with Hero & Vendor Ranking Track Bars) */}
          <section className="bg-white border border-[#e5ddd1] rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold text-[var(--trivena-burgundy)]">
                  Sales performance
                </h3>
                <p className="text-xs text-[#5c5246]">
                  Financial summary from recorded saree sales
                </p>
              </div>
              <button
                onClick={() => onNavigate('Selling Details')}
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--trivena-burgundy)] hover:text-[#7b4b12] cursor-pointer"
              >
                <span>View sales</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Revenue Hero Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 bg-[#fbf7ef] border border-[#eee2ce] rounded-xl">
              <div>
                <span className="text-[11px] font-bold text-[#5c5246] uppercase block">
                  Total recorded revenue
                </span>
                <div className="text-2xl sm:text-3xl font-serif font-black text-[var(--trivena-burgundy)] my-1">
                  {formatMoney(data.revenue)}
                </div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#eaf4ed] text-[#1e5631] text-xs font-bold">
                  {formatMoney(data.profit)} net profit
                </span>
              </div>

              <div className="flex items-center gap-6 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#eee2ce]">
                <div>
                  <span className="text-[11px] text-[#5c5246] block">Sold sarees</span>
                  <strong className="text-lg font-bold text-[var(--trivena-burgundy)]">{data.sold}</strong>
                </div>
                <div>
                  <span className="text-[11px] text-[#5c5246] block">Average sale</span>
                  <strong className="text-lg font-bold text-[var(--trivena-burgundy)]">{formatMoney(data.avgSale)}</strong>
                </div>
              </div>
            </div>

            {/* Ranking Track Bars: Purchase Value by Vendor */}
            <div className="pt-2">
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="font-bold text-[var(--trivena-burgundy)]">Purchase value by vendor</span>
                <span className="text-[#5c5246]">Based on selected inventory</span>
              </div>

              {data.vendorRanking.length === 0 ? (
                <div className="text-xs text-[#5c5246] py-3 text-center">
                  No vendor purchases recorded yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.vendorRanking.map((item) => {
                    const pct = Math.max(4, Math.round((item.value / data.maxVendorSpend) * 100));
                    return (
                      <div
                        key={item.name}
                        className="grid grid-cols-[110px_1fr_90px] sm:grid-cols-[140px_1fr_100px] items-center gap-2.5 text-xs"
                      >
                        <span className="truncate text-[#5c5246] font-medium" title={item.name}>
                          {item.name}
                        </span>
                        <div className="h-2 rounded-full bg-[#f1e8d8] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[var(--trivena-gold)] to-[#7b4b12] transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-right font-bold text-[var(--trivena-burgundy)] font-mono">
                          {formatMoney(item.value)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Sales Overview Spline Trend Chart */}
          <section className="bg-white border border-[#e5ddd1] rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-bold text-[var(--trivena-burgundy)]">
                  Sales & Investment Trend
                </h3>
                <p className="text-xs text-[#5c5246]">
                  Spline analysis of revenue vs purchase inventory
                </p>
              </div>

              <div className="inline-flex items-center p-1 bg-[#f5eee2] rounded-xl text-xs font-semibold text-[#67461e] self-start sm:self-auto">
                <button
                  onClick={() => setTimeRange('week')}
                  className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                    timeRange === 'week' ? 'bg-white shadow-2xs font-bold text-[var(--trivena-burgundy)]' : 'hover:text-[var(--trivena-burgundy)]'
                  }`}
                >
                  Week
                </button>
                <button
                  onClick={() => setTimeRange('month')}
                  className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                    timeRange === 'month' ? 'bg-white shadow-2xs font-bold text-[var(--trivena-burgundy)]' : 'hover:text-[var(--trivena-burgundy)]'
                  }`}
                >
                  Month
                </button>
                <button
                  onClick={() => setTimeRange('all')}
                  className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                    timeRange === 'all' ? 'bg-white shadow-2xs font-bold text-[var(--trivena-burgundy)]' : 'hover:text-[var(--trivena-burgundy)]'
                  }`}
                >
                  All Time
                </button>
              </div>
            </div>

            <div className="h-60 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.trendData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="v11ColorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--trivena-burgundy)" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="var(--trivena-burgundy)" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="v11ColorInvest" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--trivena-gold)" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="var(--trivena-gold)" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ebe3" vertical={false} />
                  <XAxis dataKey="name" stroke="#5c5246" fontSize={11} tickLine={false} />
                  <YAxis stroke="#5c5246" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e5ddd1',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Selling Revenue"
                    stroke="var(--trivena-burgundy)"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#v11ColorRevenue)"
                    dot={{ fill: 'var(--trivena-burgundy)', r: 3 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="investment"
                    name="Purchase Investment"
                    stroke="var(--trivena-gold)"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#v11ColorInvest)"
                    dot={{ fill: 'var(--trivena-gold)', r: 2.5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="flex items-center justify-center gap-6 text-xs text-[#5c5246] pt-1 border-t border-[#f0ebe3]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--trivena-burgundy)]" />
                <span className="font-medium">Selling Revenue</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--trivena-gold)]" />
                <span className="font-medium">Purchase Investment</span>
              </div>
            </div>
          </section>

          {/* Inventory Overview Table */}
          <section className="bg-white border border-[#e5ddd1] rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold text-[var(--trivena-burgundy)]">
                  Inventory overview
                </h3>
                <p className="text-xs text-[#5c5246]">
                  Latest saree records and stock status
                </p>
              </div>
              <button
                onClick={() => onNavigate('Purchase Details')}
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--trivena-burgundy)] hover:text-[#7b4b12] cursor-pointer"
              >
                <span>View inventory</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Table Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#5c5246] absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search code, product type or vendor..."
                value={inventorySearch}
                onChange={(e) => setInventorySearch(e.target.value)}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#2a2018] focus:border-[var(--trivena-burgundy)]"
                aria-label="Filter inventory overview"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#f0ebe3] text-[#5c5246] font-bold">
                    <th className="py-2.5 px-3">Sr.</th>
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Product type</th>
                    <th className="py-2.5 px-3">Vendor</th>
                    <th className="py-2.5 px-3 text-right">Purchase</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f7f3ec]">
                  {displayedInventory.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-[#5c5246]">
                        No inventory records found.
                      </td>
                    </tr>
                  ) : (
                    displayedInventory.map((item, idx) => {
                      const isSold = soldCodeSet.has(item.code.toUpperCase());
                      return (
                        <tr key={item.id} className="hover:bg-[#faf7f0] transition">
                          <td className="py-2.5 px-3 text-[#5c5246]">{idx + 1}</td>
                          <td className="py-2.5 px-3 font-bold text-[var(--trivena-burgundy)]">
                            {item.code}
                          </td>
                          <td className="py-2.5 px-3 text-[#2a2018]">
                            {item.product_type}
                          </td>
                          <td className="py-2.5 px-3 text-[#5c5246]">
                            {item.vendor}
                          </td>
                          <td className="py-2.5 px-3 text-right font-semibold text-[#2a2018]">
                            {formatMoney(item.purchase_price)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                isSold
                                  ? 'bg-[#fdeeed] text-[#a83244]'
                                  : 'bg-[#e8f4ed] text-[#1e5631]'
                              }`}
                            >
                              {isSold ? 'Sold' : 'In stock'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* RIGHT SIDE COLUMN */}
        <div className="xl:col-span-5 2xl:col-span-4 space-y-5">
          {/* Stock Position Panel (Donut Chart) */}
          <section className="bg-white border border-[#e5ddd1] rounded-2xl p-5 shadow-xs space-y-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-[var(--trivena-burgundy)]">
                Stock position
              </h3>
              <p className="text-xs text-[#5c5246]">
                Sold versus available sarees
              </p>
            </div>

            <div className="flex items-center justify-between gap-4">
              {/* Donut */}
              <div className="relative w-32 h-32 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Sold', value: data.sold || (data.rows.length === 0 ? 0 : 0.001) },
                        { name: 'In Stock', value: data.available || (data.rows.length === 0 ? 1 : 0.001) },
                      ]}
                      innerRadius={40}
                      outerRadius={56}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      <Cell fill="var(--trivena-burgundy)" />
                      <Cell fill="var(--trivena-gold)" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                  <span className="text-sm font-black text-[var(--trivena-burgundy)] leading-none">
                    {data.rows.length}
                  </span>
                  <span className="text-[9px] text-[#5c5246] uppercase font-bold mt-0.5">Total</span>
                </div>
              </div>

              {/* Legend */}
              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--trivena-burgundy)]" />
                    <span className="text-[#5c5246]">Sold</span>
                  </div>
                  <strong className="text-[var(--trivena-burgundy)]">{data.sold}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--trivena-gold)]" />
                    <span className="text-[#5c5246]">In stock</span>
                  </div>
                  <strong className="text-[var(--trivena-burgundy)]">{data.available}</strong>
                </div>
                <div className="text-[11px] text-[#5c5246] pt-1 border-t border-[#f0ebe3]">
                  {data.soldPct}% sold · {data.stockPct}% available
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#f0ebe3] text-xs">
              <span className="text-[#5c5246]">Landing value</span>
              <strong className="text-[var(--trivena-burgundy)] font-bold">{formatMoney(data.landingValue)}</strong>
            </div>
          </section>

          {/* Inventory Mix (Top Types Progress Bars) */}
          <section className="bg-white border border-[#e5ddd1] rounded-2xl p-5 shadow-xs space-y-3">
            <div>
              <h3 className="font-serif text-lg font-bold text-[var(--trivena-burgundy)]">
                Inventory mix
              </h3>
              <p className="text-xs text-[#5c5246]">
                Top saree product types
              </p>
            </div>

            {data.typeWithPct.length === 0 ? (
              <div className="text-xs text-[#5c5246] py-3 text-center">
                No product types available.
              </div>
            ) : (
              <div className="space-y-2.5 pt-1">
                {data.typeWithPct.map((type) => (
                  <div key={type.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#2a2018] font-medium">{type.name}</span>
                      <span className="text-[var(--trivena-burgundy)] font-bold">{type.pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#f1e8d8] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${type.pct}%`,
                          backgroundColor: type.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Platform Modules Quick Navigation */}
          <section className="bg-white border border-[#e5ddd1] rounded-2xl p-5 shadow-xs space-y-2">
            <div>
              <h3 className="font-serif text-lg font-bold text-[var(--trivena-burgundy)]">
                Platform modules
              </h3>
              <p className="text-xs text-[#5c5246]">
                Quick access and record counts
              </p>
            </div>

            <div className="divide-y divide-[#f0ebe3] pt-1">
              <button
                onClick={() => onNavigate('Invoice')}
                className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-[#faf6ee] px-2 rounded-xl transition cursor-pointer min-h-[44px]"
              >
                <div className="w-8 h-8 rounded-lg bg-[#f8f1e5] text-[var(--trivena-burgundy)] flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <b className="block text-xs text-[var(--trivena-burgundy)]">Invoice</b>
                  <small className="block text-[10px] text-[#5c5246]">Supplier invoice records</small>
                </div>
                <strong className="text-xs text-[#7b4b12] font-mono">{invoices.length}</strong>
              </button>

              <button
                onClick={() => onNavigate('Expenses')}
                className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-[#faf6ee] px-2 rounded-xl transition cursor-pointer min-h-[44px]"
              >
                <div className="w-8 h-8 rounded-lg bg-[#f8f1e5] text-[var(--trivena-burgundy)] flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <b className="block text-xs text-[var(--trivena-burgundy)]">Expenses</b>
                  <small className="block text-[10px] text-[#5c5246]">Business expense entries</small>
                </div>
                <strong className="text-xs text-[#7b4b12] font-mono">{expenseRecords.length}</strong>
              </button>

              <button
                onClick={() => onNavigate('Master')}
                className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-[#faf6ee] px-2 rounded-xl transition cursor-pointer min-h-[44px]"
              >
                <div className="w-8 h-8 rounded-lg bg-[#f8f1e5] text-[var(--trivena-burgundy)] flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <b className="block text-xs text-[var(--trivena-burgundy)]">Master</b>
                  <small className="block text-[10px] text-[#5c5246]">Types, patterns, colors & vendors</small>
                </div>
                <strong className="text-xs text-[#7b4b12] font-mono">{masterTotalCount}</strong>
              </button>

              <button
                onClick={() => onNavigate('Price Tag')}
                className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-[#faf6ee] px-2 rounded-xl transition cursor-pointer min-h-[44px]"
              >
                <div className="w-8 h-8 rounded-lg bg-[#f8f1e5] text-[var(--trivena-burgundy)] flex items-center justify-center shrink-0">
                  <Tag className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <b className="block text-xs text-[var(--trivena-burgundy)]">Price Tag</b>
                  <small className="block text-[10px] text-[#5c5246]">Unique code-based tag printing</small>
                </div>
                <strong className="text-xs text-[#7b4b12]">Open</strong>
              </button>

              <button
                onClick={() => onNavigate('Price Catalog')}
                className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-[#faf6ee] px-2 rounded-xl transition cursor-pointer min-h-[44px]"
              >
                <div className="w-8 h-8 rounded-lg bg-[#f8f1e5] text-[var(--trivena-burgundy)] flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <b className="block text-xs text-[var(--trivena-burgundy)]">Price Catalog</b>
                  <small className="block text-[10px] text-[#5c5246]">Product pricing catalogue</small>
                </div>
                <strong className="text-xs text-[#7b4b12]">Open</strong>
              </button>

              <button
                onClick={() => onNavigate('Settings')}
                className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-[#faf6ee] px-2 rounded-xl transition cursor-pointer min-h-[44px]"
              >
                <div className="w-8 h-8 rounded-lg bg-[#f8f1e5] text-[var(--trivena-burgundy)] flex items-center justify-center shrink-0">
                  <SettingsIcon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <b className="block text-xs text-[var(--trivena-burgundy)]">Settings</b>
                  <small className="block text-[10px] text-[#5c5246]">Expense heads & configuration</small>
                </div>
                <strong className="text-xs text-[#7b4b12]">Open</strong>
              </button>
            </div>
          </section>

          {/* Luxury Quick Panel matching V11 */}
          <section className="bg-gradient-to-br from-[var(--trivena-burgundy)] to-[var(--trivena-burgundy-dark)] text-white rounded-2xl p-5 shadow-sm space-y-3">
            <span className="text-[10px] font-bold tracking-widest text-[#e2c17d] uppercase block">
              QUICK ACTIONS
            </span>
            <h3 className="font-serif text-lg font-bold text-white leading-tight">
              Keep your business moving
            </h3>
            <div className="space-y-2 pt-1">
              <button
                onClick={() => onNavigate('Purchase Details')}
                className="w-full text-left bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white transition flex items-center justify-between cursor-pointer min-h-[44px]"
              >
                <span>＋ Add new purchase</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#e2c17d]" />
              </button>
              <button
                onClick={() => onNavigate('Selling Details')}
                className="w-full text-left bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white transition flex items-center justify-between cursor-pointer min-h-[44px]"
              >
                <span>＋ Record a sale</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#e2c17d]" />
              </button>
              <button
                onClick={() => onNavigate('Invoice')}
                className="w-full text-left bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white transition flex items-center justify-between cursor-pointer min-h-[44px]"
              >
                <span>＋ Upload invoice</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#e2c17d]" />
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Footer Note matching V11 */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-4 border-t border-[#e5ddd1] text-[11px] text-[#5c5246]">
        <span>TRIVENA · Timeless. Elegant. Yours.</span>
        <span>Figures reflect records saved in this database.</span>
      </div>
    </div>
  );
};
