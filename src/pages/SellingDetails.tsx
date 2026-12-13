import React, { useState, useMemo } from 'react';
import {
  Plus,
  ShoppingBag,
  Eye,
  Trash2,
  CheckCircle,
  AlertCircle,
  Search,
  Calendar,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { PageHeader } from '../components/ui/PageHeader';
import { DataTable, Column, QuickFilterTab } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { SellingRecord, Product } from '../types';
import { calculatePricing } from '../lib/calculations';
import { formatMoney, formatDate } from '../lib/formatters';
import { exportSalesToExcel } from '../lib/excel';

export const SellingDetails: React.FC = () => {
  const {
    sellingRecords,
    products,
    addSellingRecord,
    deleteSellingRecord,
    deleteSellingRecordsBulk,
    masterDefaults,
  } = useData();

  const { success, error } = useToast();

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<SellingRecord | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Selling Workflow State
  const [inputCode, setInputCode] = useState('');
  const [matchedProduct, setMatchedProduct] = useState<Product | null>(null);

  // Pricing Form Fields matching Image 2
  const [sellingPrice, setSellingPrice] = useState<string>('');
  const [customTagPrice, setCustomTagPrice] = useState<string>('');
  const [purchaseCost, setPurchaseCost] = useState<number>(0);
  const [expensesAmount, setExpensesAmount] = useState<number>(masterDefaults.defaultExpenses || 260);
  const [marginPercent, setMarginPercent] = useState<number>(masterDefaults.defaultMargin || 95);
  const [saleDate, setSaleDate] = useState(new Date().toISOString().slice(0, 10));
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const soldCodeSet = useMemo(
    () => new Set(sellingRecords.map((s) => s.code.toUpperCase())),
    [sellingRecords]
  );

  const availableProducts = useMemo(
    () => products.filter((p) => !soldCodeSet.has(p.code.toUpperCase())),
    [products, soldCodeSet]
  );

  const handleSelectCode = (code: string) => {
    setInputCode(code);
    if (!code) {
      setMatchedProduct(null);
      setPurchaseCost(0);
      setExpensesAmount(masterDefaults.defaultExpenses || 260);
      setCustomTagPrice('');
      setSellingPrice('');
      return;
    }

    const found = products.find((p) => p.code.toUpperCase() === code.toUpperCase());
    if (found) {
      setMatchedProduct(found);
      const purchase = Number(found.purchase_price) || 0;
      const expenses = Number(found.expense_snapshot ?? (masterDefaults.defaultExpenses || 260));
      const margin = masterDefaults.defaultMargin || 95;
      const extra = 160;
      const landing = purchase + expenses;
      const marginAmt = landing * (1 + margin / 100);
      const calcPrice = Math.round(marginAmt + extra);

      setPurchaseCost(purchase);
      setExpensesAmount(expenses);
      setMarginPercent(margin);
      setCustomTagPrice(String(calcPrice));
      setSellingPrice(String(calcPrice));
    } else {
      setMatchedProduct(null);
    }
  };

  // Calculation matching Image 2 formula:
  // Discount Amount = Tag - Selling
  // Discount % = Discount ÷ Tag × 100
  // Profit = Selling - Purchase - Expenses
  const liveCalc = useMemo(() => {
    const tag = parseFloat(customTagPrice) || 0;
    const sell = parseFloat(sellingPrice) || 0;
    const purchase = purchaseCost || 0;
    const expenses = expensesAmount || 0;

    let discountAmount = 0;
    let discountPercent = 0;

    if (tag > 0 && sell > 0) {
      discountAmount = Math.max(0, tag - sell);
      discountPercent = (discountAmount / tag) * 100;
    }

    const profit = sell - purchase - expenses;

    return {
      discountAmount,
      discountPercent,
      profit,
      tagPrice: tag,
      sellingPrice: sell,
      purchase,
      expenses,
    };
  }, [customTagPrice, sellingPrice, purchaseCost, expensesAmount]);

  const handleSaleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCode) {
      error('Please select an in-stock saree Code.');
      return;
    }

    if (soldCodeSet.has(inputCode.toUpperCase())) {
      error(`Saree Code "${inputCode}" has already been sold.`);
      return;
    }

    const found = matchedProduct || products.find((p) => p.code.toUpperCase() === inputCode.toUpperCase());
    if (!found) {
      error(`Saree Code "${inputCode}" not found in Purchase Details.`);
      return;
    }

    const actualSell = parseFloat(sellingPrice);
    if (!actualSell || actualSell <= 0) {
      error('Please enter a valid Selling Price.');
      return;
    }

    const landingCost = purchaseCost + expensesAmount;
    const calcTagPrice = parseFloat(customTagPrice) || actualSell;

    const ok = await addSellingRecord({
      product_id: found.id,
      code: found.code,
      product_type: found.product_type,
      pattern: found.pattern,
      color: found.color,
      vendor: found.vendor,
      purchase_price: purchaseCost,
      purchase_expenses: expensesAmount,
      landing_cost: landingCost,
      margin_percent: marginPercent,
      extra_expenses: 160,
      calculated_price: calcTagPrice,
      tag_price: calcTagPrice,
      selling_price: actualSell,
      discount_amount: liveCalc.discountAmount,
      discount_percent: liveCalc.discountPercent,
      profit: liveCalc.profit,
      sale_date: saleDate,
      customer_name: customerName.trim() || undefined,
      customer_phone: customerPhone.trim() || undefined,
    });

    if (ok) {
      setIsAddModalOpen(false);
      resetForm();
      success(`Saree ${found.code} marked as sold successfully!`);
    }
  };

  const resetForm = () => {
    setInputCode('');
    setMatchedProduct(null);
    setPurchaseCost(0);
    setExpensesAmount(masterDefaults.defaultExpenses || 260);
    setCustomTagPrice('');
    setSellingPrice('');
    setCustomerName('');
    setCustomerPhone('');
  };

  const openViewModal = (record: SellingRecord) => {
    setSelectedRecord(record);
    setIsViewModalOpen(true);
  };

  // Quick Filter Tabs for Sales
  const quickFilterTabs: QuickFilterTab[] = useMemo(() => {
    return [
      { id: 'all', label: 'All Sales', count: sellingRecords.length, predicate: () => true },
      {
        id: 'profit',
        label: 'Profitable (> ₹500)',
        count: sellingRecords.filter((s) => s.profit >= 500).length,
        predicate: (s: SellingRecord) => s.profit >= 500,
      },
    ];
  }, [sellingRecords]);

  // Columns definition
  const columns: Column<SellingRecord>[] = useMemo(
    () => [
      {
        key: 'code',
        header: 'Code',
        sortable: true,
        render: (s) => (
          <div className="flex items-center gap-1.5">
            <span className="font-serif font-bold text-[var(--trivena-burgundy)] text-sm">{s.code}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#1e5631]" title="Sold" />
          </div>
        ),
      },
      {
        key: 'product_type',
        header: 'Product Type',
        sortable: true,
        render: (s) => <span className="font-medium text-[#2a2018]">{s.product_type}</span>,
      },
      {
        key: 'pattern',
        header: 'Pattern',
        sortable: true,
        render: (s) => <span className="text-[#5c5246]">{s.pattern || '—'}</span>,
      },
      {
        key: 'vendor',
        header: 'Vendor',
        sortable: true,
        render: (s) => <span className="text-[#5c5246]">{s.vendor || '—'}</span>,
      },
      {
        key: 'purchase_price',
        header: 'Purchase',
        align: 'right',
        sortable: true,
        render: (s) => (
          <span className="text-[#5c5246]">{formatMoney(s.purchase_price)}</span>
        ),
      },
      {
        key: 'margin_percent',
        header: 'Margin %',
        align: 'right',
        sortable: true,
        render: (s) => <span>{s.margin_percent}%</span>,
      },
      {
        key: 'tag_price',
        header: 'Tag Price',
        align: 'right',
        sortable: true,
        render: (s) => (
          <span className="font-medium text-[#5c5246]">{formatMoney(s.tag_price)}</span>
        ),
      },
      {
        key: 'selling_price',
        header: 'Actual Selling',
        align: 'right',
        sortable: true,
        render: (s) => (
          <span className="font-bold text-[var(--trivena-burgundy)] font-mono text-sm">
            {formatMoney(s.selling_price)}
          </span>
        ),
      },
      {
        key: 'discount_amount',
        header: 'Discount',
        align: 'right',
        sortable: true,
        render: (s) => (
          <span className="text-[#7b4b12] text-xs">
            {formatMoney(s.discount_amount)}
            {s.discount_percent > 0 && ` (${s.discount_percent.toFixed(0)}%)`}
          </span>
        ),
      },
      {
        key: 'profit',
        header: 'Profit',
        align: 'right',
        sortable: true,
        render: (s) => (
          <span
            className={`font-serif font-bold text-sm ${
              s.profit >= 0 ? 'text-[#1e5631]' : 'text-[#a83244]'
            }`}
          >
            {s.profit >= 0 ? '+' : ''}
            {formatMoney(s.profit)}
          </span>
        ),
      },
      {
        key: 'sale_date',
        header: 'Sale Date',
        sortable: true,
        render: (s) => (
          <span className="text-xs text-[#5c5246]">{formatDate(s.sale_date)}</span>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'center',
        render: (s) => (
          <div className="flex items-center justify-center gap-1">
            <button
              onClick={() => openViewModal(s)}
              className="p-1.5 text-[#5c5246] hover:text-[var(--trivena-burgundy)] hover:bg-[#faf6ee] rounded-lg transition cursor-pointer"
              title="View Sale Breakdown"
              aria-label="View sale details"
            >
              <Eye className="w-4 h-4" />
            </button>
            <button
              onClick={() => setDeleteTargetId(s.id)}
              className="p-1.5 text-[#5c5246] hover:text-[#a83244] hover:bg-[#faf4f2] rounded-lg transition cursor-pointer"
              title="Delete Sale Record"
              aria-label="Delete sale record"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inventory"
        title="Selling details"
        description="Record individual saree sales. Saree code lookup automatically populates product parameters, calculates margin and profit, and locks the unique saree code against duplicate sales."
        actions={
          <button
            type="button"
            onClick={() => {
              resetForm();
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-4 py-2 bg-[var(--trivena-maroon)] hover:bg-[var(--trivena-maroon-hover)] text-[13px] font-medium text-white rounded-[8px] shadow-[0_1px_2px_rgba(43,26,18,0.06)] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[var(--trivena-gold-light)]" />
            <span>Record sale</span>
          </button>
        }
      />

      {/* Sales Register Table with Smart Filters */}
      <DataTable
        data={sellingRecords}
        columns={columns}
        keyExtractor={(s) => s.id}
        onBulkDelete={deleteSellingRecordsBulk}
        onExportExcel={() => exportSalesToExcel(sellingRecords)}
        searchPlaceholder="Search by Code, Type, Vendor, Customer..."
        emptyMessage="No sales recorded yet. Click 'Record sale' to register your first saree sale."
        emptyState={
          <EmptyState
            icon={<ShoppingBag className="w-5 h-5" strokeWidth={1.75} />}
            title="No sales recorded yet"
            description="Select an available saree code to record your first sale and calculate margins automatically."
            actionLabel="Record sale"
            onAction={() => {
              resetForm();
              setIsAddModalOpen(true);
            }}
          />
        }
        quickFilterTabs={quickFilterTabs}
      />

      {/* MODAL: Add Selling Detail (Matching Exact User Screenshot Image 2) */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Selling Detail"
        subtitle="Discount Amount = Tag - Selling. Discount % = Discount ÷ Tag × 100. Profit = Selling - Purchase - Expenses."
        maxWidth="xl"
      >
        <form onSubmit={handleSaleSubmit} className="space-y-4">
          {/* Row 1: Code dropdown with side hint */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#5c5246] block">
                Code <span className="text-[#a83244]">*</span>
              </label>
              <span className="text-xs text-[#5c5246]">Enter a product Code.</span>
            </div>
            <select
              value={inputCode}
              onChange={(e) => handleSelectCode(e.target.value)}
              required
              className="w-full bg-white border border-[var(--trivena-gold)] rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#2a2018] focus:border-[var(--trivena-burgundy)] cursor-pointer min-h-[42px]"
            >
              <option value="">E.G. TRIS01</option>
              {availableProducts.map((p) => (
                <option key={p.id} value={p.code}>
                  {p.code} — {p.product_type} {p.color ? `(${p.color})` : ''} · ₹{p.purchase_price}
                </option>
              ))}
            </select>
          </div>

          {/* Row 2: Selling Price * and Tag Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#5c5246] block">
                Selling Price (₹) <span className="text-[#a83244]">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="e.g. 1599"
                className="w-full bg-white border border-[#e5ddd1] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#2a2018] focus:border-[var(--trivena-burgundy)] min-h-[40px]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#5c5246] block">
                Tag Price (₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={customTagPrice}
                onChange={(e) => setCustomTagPrice(e.target.value)}
                placeholder="1730"
                className="w-full bg-[#fcf5eb] border border-[#eee3cf] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#2a2018] focus:border-[var(--trivena-gold)] min-h-[40px]"
              />
            </div>
          </div>

          {/* Row 3: Purchase (₹) and Expenses (₹) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#5c5246] block">
                Purchase (₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={purchaseCost || ''}
                onChange={(e) => setPurchaseCost(parseFloat(e.target.value) || 0)}
                placeholder="745.50"
                className="w-full bg-[#fcf5eb] border border-[#eee3cf] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#2a2018] min-h-[40px]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#5c5246] block">
                Expenses (₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={expensesAmount || ''}
                onChange={(e) => setExpensesAmount(parseFloat(e.target.value) || 0)}
                placeholder="260"
                className="w-full bg-[#fcf5eb] border border-[#eee3cf] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#2a2018] min-h-[40px]"
              />
            </div>
          </div>

          {/* Row 4: Margin % and Sale Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#5c5246] block">
                Margin %
              </label>
              <input
                type="number"
                step="1"
                value={marginPercent || ''}
                onChange={(e) => setMarginPercent(parseFloat(e.target.value) || 0)}
                placeholder="95"
                className="w-full bg-[#fcf5eb] border border-[#eee3cf] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#2a2018] min-h-[40px]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#5c5246] block">
                Sale Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  required
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  className="w-full bg-white border border-[#e5ddd1] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#2a2018] min-h-[40px]"
                />
              </div>
            </div>
          </div>

          {/* Row 5: Customer Name and Customer Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#5c5246] block">
                Customer Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Optional"
                className="w-full bg-white border border-[#e5ddd1] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#2a2018] focus:border-[var(--trivena-burgundy)] min-h-[40px]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#5c5246] block">
                Customer Phone
              </label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Optional"
                className="w-full bg-white border border-[#e5ddd1] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#2a2018] focus:border-[var(--trivena-burgundy)] min-h-[40px]"
              />
            </div>
          </div>

          {/* Row 6: Live Calculation Card (Matching Image 2 exact 3-metric container) */}
          <div className="bg-[#fcf8f0] border border-[#eee2ce] rounded-xl p-4 flex items-center justify-between text-xs">
            <div>
              <span className="text-[10px] font-bold text-[#8b7a66] uppercase block tracking-wider">
                DISCOUNT AMOUNT
              </span>
              <strong className="text-sm font-serif font-black text-[#2a2018]">
                {formatMoney(liveCalc.discountAmount)}
              </strong>
            </div>

            <div>
              <span className="text-[10px] font-bold text-[#8b7a66] uppercase block tracking-wider">
                DISCOUNT %
              </span>
              <strong className="text-sm font-serif font-black text-[#2a2018]">
                {liveCalc.discountPercent.toFixed(2)}%
              </strong>
            </div>

            <div>
              <span className="text-[10px] font-bold text-[#8b7a66] uppercase block tracking-wider">
                PROFIT
              </span>
              <strong
                className={`text-sm font-serif font-black ${
                  liveCalc.profit >= 0 ? 'text-[#1e5631]' : 'text-[#a83244]'
                }`}
              >
                {liveCalc.profit >= 0 ? '+' : ''}
                {formatMoney(liveCalc.profit)}
              </strong>
            </div>
          </div>

          {/* Modal Footer (Matching Image 2 Cancel and Save Selling Detail buttons) */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#f0ebe3]">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-5 py-2 rounded-xl text-xs font-bold text-[#5c5246] bg-white border border-[#e5ddd1] hover:bg-[#faf6ee] transition cursor-pointer min-h-[40px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold bg-[#945864] hover:bg-[#7d4853] text-white transition shadow-xs cursor-pointer min-h-[40px]"
            >
              Save Selling Detail
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: View Sale Record Details */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        title="Sale Record Overview"
        subtitle={`Transaction audit for Saree ${selectedRecord?.code}`}
        maxWidth="md"
      >
        {selectedRecord && (
          <div className="space-y-4 text-xs">
            <div className="bg-[#faf4f2] p-4 rounded-2xl border border-[#ede4db] grid grid-cols-2 gap-3">
              <div>
                <span className="text-[#5c5246] block">Saree Code:</span>
                <strong className="text-base text-[var(--trivena-burgundy)] font-serif">
                  {selectedRecord.code}
                </strong>
              </div>
              <div>
                <span className="text-[#5c5246] block">Sale Date:</span>
                <strong className="text-[#2a2018]">
                  {formatDate(selectedRecord.sale_date)}
                </strong>
              </div>
              <div>
                <span className="text-[#5c5246] block">Product Type:</span>
                <strong className="text-[#2a2018]">{selectedRecord.product_type}</strong>
              </div>
              <div>
                <span className="text-[#5c5246] block">Pattern / Color:</span>
                <strong className="text-[#2a2018]">
                  {selectedRecord.pattern} · {selectedRecord.color || '—'}
                </strong>
              </div>
            </div>

            <div className="border border-[#e5ddd1] rounded-2xl p-4 space-y-2 bg-white">
              <div className="flex justify-between">
                <span className="text-[#5c5246]">Purchase Cost:</span>
                <strong className="text-[#2a2018]">{formatMoney(selectedRecord.purchase_price)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5c5246]">Purchase Expenses:</span>
                <span className="text-[#5c5246]">{formatMoney(selectedRecord.purchase_expenses)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5c5246]">Landing Cost:</span>
                <strong className="text-[#2a2018]">{formatMoney(selectedRecord.landing_cost)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5c5246]">Configured Margin:</span>
                <span className="text-[#5c5246]">{selectedRecord.margin_percent}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5c5246]">Tag Price:</span>
                <span className="text-[#5c5246]">{formatMoney(selectedRecord.tag_price)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold border-t border-[#f0ebe3] pt-2">
                <span className="text-[var(--trivena-burgundy)]">Actual Selling Price:</span>
                <span className="text-[var(--trivena-burgundy)] font-mono">
                  {formatMoney(selectedRecord.selling_price)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#7b4b12]">
                <span>Customer Discount:</span>
                <span>
                  {formatMoney(selectedRecord.discount_amount)} ({selectedRecord.discount_percent.toFixed(1)}%)
                </span>
              </div>
              <div className="flex justify-between text-base font-serif font-black border-t border-[#f0ebe3] pt-2">
                <span className="text-[var(--trivena-burgundy)]">Net Profit:</span>
                <span
                  className={selectedRecord.profit >= 0 ? 'text-[#1e5631]' : 'text-[#a83244]'}
                >
                  {selectedRecord.profit >= 0 ? '+' : ''}
                  {formatMoney(selectedRecord.profit)}
                </span>
              </div>
            </div>

            {(selectedRecord.customer_name || selectedRecord.customer_phone) && (
              <div className="bg-[#fcfbf9] p-3 rounded-xl border border-[#e5ddd1] space-y-1">
                <span className="text-[#5c5246] font-bold block">Customer Details:</span>
                <div className="text-[#2a2018]">
                  {selectedRecord.customer_name || 'Anonymous'}{' '}
                  {selectedRecord.customer_phone && `(${selectedRecord.customer_phone})`}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* CONFIRM DIALOG: Delete Record */}
      <ConfirmDialog
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={async () => {
          if (deleteTargetId) {
            await deleteSellingRecord(deleteTargetId);
            setDeleteTargetId(null);
            success('Sale record deleted and saree code released back to stock.');
          }
        }}
        title="Delete Sale Record"
        message="Are you sure you want to delete this sale record? Deleting this record will automatically restore the saree back to available inventory."
        confirmLabel="Delete Sale"
      />
    </div>
  );
};
