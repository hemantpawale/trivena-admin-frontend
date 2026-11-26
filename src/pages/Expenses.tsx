import React, { useState, useMemo } from 'react';
import {
  Receipt,
  Wallet,
  Tag,
  Building2,
  Plus,
  Trash2,
  Edit2,
  Eye,
  FileSpreadsheet,
  Search,
  Filter,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { ExpenseRecord } from '../types';
import { formatMoney, formatDate } from '../lib/formatters';
import { exportExpensesToExcel } from '../lib/excel';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export const Expenses: React.FC = () => {
  const {
    expenseRecords,
    addExpenseRecord,
    updateExpenseRecord,
    deleteExpenseRecord,
    deleteExpenseRecordsBulk,
    vendors,
  } = useData();

  const { success, error } = useToast();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVendorFilter, setSelectedVendorFilter] = useState('');

  // Multi-selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<ExpenseRecord | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    vendor: '',
    expense_date: new Date().toISOString().slice(0, 10),
    description: '',
    quantity: '1',
    per_qty_cost: '',
    discount_percent: '0',
    gst_percent: '0',
    paid_by: 'Bank Transfer',
  });

  // Calculate live preview totals
  const liveTotals = useMemo(() => {
    const qty = Math.max(0, parseFloat(formData.quantity) || 0);
    const cost = Math.max(0, parseFloat(formData.per_qty_cost) || 0);
    const subtotal = qty * cost;
    const discount = Math.min(100, Math.max(0, parseFloat(formData.discount_percent) || 0));
    const discountValue = (subtotal * discount) / 100;
    const taxable = Math.max(0, subtotal - discountValue);
    const gst = Math.max(0, parseFloat(formData.gst_percent) || 0);
    const gstValue = (taxable * gst) / 100;
    const total = taxable + gstValue;

    return {
      subtotal,
      discountValue,
      gstValue,
      total,
    };
  }, [
    formData.quantity,
    formData.per_qty_cost,
    formData.discount_percent,
    formData.gst_percent,
  ]);

  // Overall Statistics
  const totalExpenseSum = useMemo(() => {
    return expenseRecords.reduce((sum, e) => sum + Number(e.total_expense || 0), 0);
  }, [expenseRecords]);

  const uniqueCategories = useMemo(() => {
    const set = new Set(expenseRecords.map((e) => e.vendor).filter(Boolean));
    return Array.from(set).sort();
  }, [expenseRecords]);

  const uniquePaidAccounts = useMemo(() => {
    const set = new Set(expenseRecords.map((e) => e.paid_by).filter(Boolean));
    return Array.from(set).sort();
  }, [expenseRecords]);

  // Filtered Expenses
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenseRecords.filter((rec) => {
      const matchVendor = !selectedVendorFilter || rec.vendor === selectedVendorFilter;
      const matchQuery =
        !q ||
        rec.vendor.toLowerCase().includes(q) ||
        rec.description.toLowerCase().includes(q) ||
        (rec.paid_by && rec.paid_by.toLowerCase().includes(q));
      return matchVendor && matchQuery;
    });
  }, [expenseRecords, searchQuery, selectedVendorFilter]);

  // Selection handlers
  const isAllSelected =
    filteredRecords.length > 0 &&
    filteredRecords.every((rec) => selectedIds.includes(rec.id));

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredRecords.map((rec) => rec.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDeleteSelected = async () => {
    if (!selectedIds.length) return;
    setIsBulkDeleting(true);
    await deleteExpenseRecordsBulk(selectedIds);
    setSelectedIds([]);
    setIsBulkDeleting(false);
  };

  const resetForm = () => {
    setFormData({
      vendor: '',
      expense_date: new Date().toISOString().slice(0, 10),
      description: '',
      quantity: '1',
      per_qty_cost: '',
      discount_percent: '0',
      gst_percent: '0',
      paid_by: 'Bank Transfer',
    });
  };

  const handleOpenAdd = () => {
    resetForm();
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (rec: ExpenseRecord) => {
    setSelectedRecord(rec);
    setFormData({
      vendor: rec.vendor,
      expense_date: rec.expense_date,
      description: rec.description,
      quantity: String(rec.quantity),
      per_qty_cost: String(rec.per_qty_cost),
      discount_percent: String(rec.discount_percent),
      gst_percent: String(rec.gst_percent),
      paid_by: rec.paid_by || 'Bank Transfer',
    });
    setIsEditModalOpen(true);
  };

  const handleOpenView = (rec: ExpenseRecord) => {
    setSelectedRecord(rec);
    setIsViewModalOpen(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.vendor.trim() || !formData.description.trim()) {
      error('Please complete Vendor and Product Description.');
      return;
    }
    const qty = parseFloat(formData.quantity) || 1;
    const cost = parseFloat(formData.per_qty_cost) || 0;
    if (cost < 0 || qty <= 0) {
      error('Please enter valid quantity and cost values.');
      return;
    }

    const ok = await addExpenseRecord({
      expense_date: formData.expense_date,
      vendor: formData.vendor.trim(),
      description: formData.description.trim(),
      quantity: qty,
      per_qty_cost: cost,
      discount_percent: parseFloat(formData.discount_percent) || 0,
      gst_percent: parseFloat(formData.gst_percent) || 0,
      subtotal: liveTotals.subtotal,
      discount_amount: liveTotals.discountValue,
      gst_amount: liveTotals.gstValue,
      total_expense: liveTotals.total,
      paid_by: formData.paid_by.trim() || undefined,
    });

    if (ok) {
      setIsAddModalOpen(false);
      resetForm();
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;

    const qty = parseFloat(formData.quantity) || 1;
    const cost = parseFloat(formData.per_qty_cost) || 0;

    const ok = await updateExpenseRecord(selectedRecord.id, {
      expense_date: formData.expense_date,
      vendor: formData.vendor.trim(),
      description: formData.description.trim(),
      quantity: qty,
      per_qty_cost: cost,
      discount_percent: parseFloat(formData.discount_percent) || 0,
      gst_percent: parseFloat(formData.gst_percent) || 0,
      subtotal: liveTotals.subtotal,
      discount_amount: liveTotals.discountValue,
      gst_amount: liveTotals.gstValue,
      total_expense: liveTotals.total,
      paid_by: formData.paid_by.trim() || undefined,
    });

    if (ok) {
      setIsEditModalOpen(false);
      setSelectedRecord(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#8a7376] block mb-1">
            SALES & FINANCE
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[var(--trivena-burgundy)]">
            Expenses
          </h1>
          <p className="text-xs sm:text-sm text-[#776b5d] mt-1">
            Record and manage actual business expenses with quantity, tax and payment details.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-5 py-2.5 bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] text-white font-bold rounded-xl text-xs sm:text-sm transition shadow-xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Expense</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white border border-[#e9e1d5] rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#776b5d] block">
              Expense Entries
            </span>
            <strong className="text-2xl font-serif font-bold text-[var(--trivena-burgundy)] block mt-1">
              {expenseRecords.length}
            </strong>
            <small className="text-[11px] text-[#a09485]">
              Actual records entered
            </small>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#faf6ee] text-[var(--trivena-burgundy)] flex items-center justify-center border border-[#eadcc3]">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white border border-[#e9e1d5] rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#776b5d] block">
              Total Expense Value
            </span>
            <strong className="text-2xl font-serif font-bold text-[var(--trivena-burgundy)] block mt-1">
              {formatMoney(totalExpenseSum)}
            </strong>
            <small className="text-[11px] text-[#a09485]">
              After discount and GST
            </small>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#faf6ee] text-[var(--trivena-gold)] flex items-center justify-center border border-[#eadcc3]">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white border border-[#e9e1d5] rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#776b5d] block">
              Categories / Vendors
            </span>
            <strong className="text-2xl font-serif font-bold text-[var(--trivena-burgundy)] block mt-1">
              {uniqueCategories.length}
            </strong>
            <small className="text-[11px] text-[#a09485]">
              Distinct expense vendors
            </small>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#faf6ee] text-[var(--trivena-burgundy)] flex items-center justify-center border border-[#eadcc3]">
            <Tag className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white border border-[#e9e1d5] rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#776b5d] block">
              Paid By Accounts
            </span>
            <strong className="text-2xl font-serif font-bold text-[var(--trivena-burgundy)] block mt-1">
              {uniquePaidAccounts.length}
            </strong>
            <small className="text-[11px] text-[#a09485]">
              Distinct payment labels
            </small>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#faf6ee] text-[var(--trivena-gold)] flex items-center justify-center border border-[#eadcc3]">
            <Building2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Expense Register Panel */}
      <section className="bg-white border border-[#e9e1d5] rounded-2xl p-6 shadow-xs">
        {/* Panel Head */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#f0ebe3]">
          <div>
            <h2 className="text-xl font-serif font-bold text-[var(--trivena-burgundy)]">
              Expense Register
            </h2>
            <p className="text-xs text-[#776b5d] mt-0.5">
              All entries are created by you. No sample or demo expenses are included.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-3 py-1 bg-[#faf6ee] border border-[#eadcc3] text-[#8b622a] rounded-xl text-xs font-bold">
              {filteredRecords.length} {filteredRecords.length === 1 ? 'record' : 'records'}
            </span>
            <button
              type="button"
              onClick={() => exportExpensesToExcel(filteredRecords)}
              className="px-3.5 py-1.5 bg-white border border-[#e5ddd1] hover:bg-[#faf6ee] text-[var(--trivena-burgundy)] font-bold rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 py-4 border-b border-[#f0ebe3] items-center">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-[#a09485] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by vendor, description, account..."
              className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
            />
          </div>

          <div className="sm:col-span-5 flex items-center gap-2">
            <span className="text-xs font-bold text-[#776b5d] whitespace-nowrap">
              Filter by vendor:
            </span>
            <select
              value={selectedVendorFilter}
              onChange={(e) => setSelectedVendorFilter(e.target.value)}
              className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
            >
              <option value="">All vendors</option>
              {uniqueCategories.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setSelectedVendorFilter('');
                setSearchQuery('');
              }}
              className="w-full py-2 bg-white border border-[#e5ddd1] hover:bg-[#faf6ee] text-[#776b5d] font-bold rounded-xl text-xs transition cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        </div>

        {/* Bulk Selection Bar */}
        <div className="flex items-center justify-between py-3 border-b border-[#f0ebe3] text-xs">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-[#30271f]">
              <input
                type="checkbox"
                checked={isAllSelected}
                onChange={handleToggleSelectAll}
                className="w-4 h-4 rounded text-[var(--trivena-burgundy)] border-[#e5ddd1] focus:ring-[var(--trivena-burgundy)]"
              />
              <span>Select all</span>
            </label>
            <span className="text-[#a09485]">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              disabled={selectedIds.length === 0 || isBulkDeleting}
              onClick={handleDeleteSelected}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                selectedIds.length > 0
                  ? 'bg-[#fff0f0] text-[#c93b2b] hover:bg-[#ffe3e3] cursor-pointer'
                  : 'bg-[#f5f1ea] text-[#bbb0a2] cursor-not-allowed'
              }`}
            >
              Delete Selected
            </button>
          </div>
          <span className="text-[#a09485] font-semibold">
            {filteredRecords.length} records shown
          </span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#fcfaf6] border-b border-[#e9e1d5] text-[#776b5d] font-bold">
                <th className="py-3 px-3 w-8"></th>
                <th className="py-3 px-3">Sr. No.</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Vendor / Category</th>
                <th className="py-3 px-3">Product Description</th>
                <th className="py-3 px-3 text-right">Buying Qty</th>
                <th className="py-3 px-3 text-right">Per Qty Cost</th>
                <th className="py-3 px-3 text-right">Discount</th>
                <th className="py-3 px-3 text-right">GST</th>
                <th className="py-3 px-3 text-right">Total Buying Cost</th>
                <th className="py-3 px-3">Paid By Account</th>
                <th className="py-3 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0ebe3]">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-[#a09485] italic">
                    No expense records found. Click 'Add Expense' to record your first operational cost.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec, idx) => {
                  const isSelected = selectedIds.includes(rec.id);
                  return (
                    <tr
                      key={rec.id}
                      className={`hover:bg-[#faf6ee]/50 transition ${
                        isSelected ? 'bg-[#faf4ea]' : ''
                      }`}
                    >
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(rec.id)}
                          className="w-4 h-4 rounded text-[var(--trivena-burgundy)] border-[#e5ddd1] focus:ring-[var(--trivena-burgundy)]"
                        />
                      </td>
                      <td className="py-3 px-3 text-[#776b5d]">{idx + 1}</td>
                      <td className="py-3 px-3 text-[#30271f]">
                        {formatDate(rec.expense_date)}
                      </td>
                      <td className="py-3 px-3 font-bold text-[var(--trivena-burgundy)]">
                        {rec.vendor}
                      </td>
                      <td className="py-3 px-3 text-[#30271f] max-w-xs truncate" title={rec.description}>
                        {rec.description}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-[#30271f]">
                        {rec.quantity}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-[#30271f]">
                        {formatMoney(rec.per_qty_cost)}
                      </td>
                      <td className="py-3 px-3 text-right text-[#8b622a]">
                        {rec.discount_percent > 0 ? `${rec.discount_percent}%` : '—'}
                      </td>
                      <td className="py-3 px-3 text-right text-[#776b5d]">
                        {rec.gst_percent > 0 ? `${rec.gst_percent}%` : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-serif font-bold text-[var(--trivena-burgundy)]">
                        {formatMoney(rec.total_expense)}
                      </td>
                      <td className="py-3 px-3 text-[#776b5d]">
                        {rec.paid_by || '—'}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenView(rec)}
                            className="p-1 rounded text-[#776b5d] hover:text-[var(--trivena-burgundy)] hover:bg-[#faf6ee]"
                            title="View Record"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(rec)}
                            className="p-1 rounded text-[#776b5d] hover:text-[var(--trivena-gold)] hover:bg-[#faf6ee]"
                            title="Edit Record"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTargetId(rec.id)}
                            className="p-1 rounded text-[#776b5d] hover:text-[#c93b2b] hover:bg-[#fff0f0]"
                            title="Delete Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Panel Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#f0ebe3] mt-4 text-xs text-[#776b5d]">
          <span>
            Totals are calculated as Quantity × Unit Cost, less Discount, plus GST.
          </span>
          <b className="text-sm font-bold text-[var(--trivena-burgundy)]">
            Register total: {formatMoney(totalExpenseSum)}
          </b>
        </div>
      </section>

      {/* MODAL 1: Add Expense */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Expense"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Vendor / Category *
              </label>
              <input
                type="text"
                required
                value={formData.vendor}
                onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                placeholder="e.g. Arihant Packaging"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Expense Date *
              </label>
              <input
                type="date"
                required
                value={formData.expense_date}
                onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Product Description *
              </label>
              <input
                type="text"
                required
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="e.g. Custom Printed Saree Carry Bags (Pack of 500)"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Buying Qty *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Per Qty Cost (₹) *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={formData.per_qty_cost}
                onChange={(e) => setFormData({ ...formData, per_qty_cost: e.target.value })}
                placeholder="0.00"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Discount %
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={formData.discount_percent}
                onChange={(e) => setFormData({ ...formData, discount_percent: e.target.value })}
                placeholder="0"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                GST %
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={formData.gst_percent}
                onChange={(e) => setFormData({ ...formData, gst_percent: e.target.value })}
                placeholder="0"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Paid By Account
              </label>
              <input
                type="text"
                value={formData.paid_by}
                onChange={(e) => setFormData({ ...formData, paid_by: e.target.value })}
                placeholder="Bank Transfer / Cash / Credit Card"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>
          </div>

          {/* Dynamic Calculation Breakdown */}
          <div className="bg-[#faf6ee] border border-[#eadcc3] rounded-xl p-4 space-y-2 text-xs">
            <div className="flex justify-between text-[#776b5d]">
              <span>Subtotal (Qty × Cost):</span>
              <span className="font-semibold">{formatMoney(liveTotals.subtotal)}</span>
            </div>
            {liveTotals.discountValue > 0 && (
              <div className="flex justify-between text-[#8b622a]">
                <span>Discount ({formData.discount_percent}%):</span>
                <span>− {formatMoney(liveTotals.discountValue)}</span>
              </div>
            )}
            {liveTotals.gstValue > 0 && (
              <div className="flex justify-between text-[#776b5d]">
                <span>GST ({formData.gst_percent}%):</span>
                <span>+ {formatMoney(liveTotals.gstValue)}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t border-[#eadcc3]">
              <strong className="text-sm font-bold text-[#30271f]">
                Total Expense:
              </strong>
              <strong className="font-serif text-lg font-bold text-[var(--trivena-burgundy)]">
                {formatMoney(liveTotals.total)}
              </strong>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#f0ebe3]">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 bg-white border border-[#e5ddd1] text-[#776b5d] font-bold rounded-xl text-xs hover:bg-[#faf6ee] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
            >
              Save Expense
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: Edit Expense */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedRecord(null);
        }}
        title="Edit Expense"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Vendor / Category *
              </label>
              <input
                type="text"
                required
                value={formData.vendor}
                onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Expense Date *
              </label>
              <input
                type="date"
                required
                value={formData.expense_date}
                onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Product Description *
              </label>
              <input
                type="text"
                required
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Buying Qty *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Per Qty Cost (₹) *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={formData.per_qty_cost}
                onChange={(e) => setFormData({ ...formData, per_qty_cost: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Discount %
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={formData.discount_percent}
                onChange={(e) => setFormData({ ...formData, discount_percent: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                GST %
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={formData.gst_percent}
                onChange={(e) => setFormData({ ...formData, gst_percent: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Paid By Account
              </label>
              <input
                type="text"
                value={formData.paid_by}
                onChange={(e) => setFormData({ ...formData, paid_by: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>
          </div>

          <div className="bg-[#faf6ee] border border-[#eadcc3] rounded-xl p-4 space-y-2 text-xs">
            <div className="flex justify-between text-[#776b5d]">
              <span>Subtotal:</span>
              <span className="font-semibold">{formatMoney(liveTotals.subtotal)}</span>
            </div>
            {liveTotals.discountValue > 0 && (
              <div className="flex justify-between text-[#8b622a]">
                <span>Discount ({formData.discount_percent}%):</span>
                <span>− {formatMoney(liveTotals.discountValue)}</span>
              </div>
            )}
            {liveTotals.gstValue > 0 && (
              <div className="flex justify-between text-[#776b5d]">
                <span>GST ({formData.gst_percent}%):</span>
                <span>+ {formatMoney(liveTotals.gstValue)}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t border-[#eadcc3]">
              <strong className="text-sm font-bold text-[#30271f]">
                Total Expense:
              </strong>
              <strong className="font-serif text-lg font-bold text-[var(--trivena-burgundy)]">
                {formatMoney(liveTotals.total)}
              </strong>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#f0ebe3]">
            <button
              type="button"
              onClick={() => {
                setIsEditModalOpen(false);
                setSelectedRecord(null);
              }}
              className="px-4 py-2 bg-white border border-[#e5ddd1] text-[#776b5d] font-bold rounded-xl text-xs hover:bg-[#faf6ee] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
            >
              Update Expense
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: View Expense */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setSelectedRecord(null);
        }}
        title="Expense Details"
      >
        {selectedRecord && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 bg-[#fdfbf7] p-4 rounded-xl border border-[#e5ddd1] text-xs">
              <div>
                <span className="text-[#a09485] font-semibold block">Date</span>
                <strong className="text-[#30271f] font-bold">
                  {formatDate(selectedRecord.expense_date)}
                </strong>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Vendor / Category</span>
                <strong className="text-sm font-bold text-[var(--trivena-burgundy)]">
                  {selectedRecord.vendor}
                </strong>
              </div>
              <div className="col-span-2">
                <span className="text-[#a09485] font-semibold block">Product Description</span>
                <p className="text-[#30271f] font-semibold">{selectedRecord.description}</p>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Buying Qty</span>
                <span className="text-[#30271f] font-bold">{selectedRecord.quantity}</span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Per Qty Cost</span>
                <span className="text-[#30271f] font-bold">
                  {formatMoney(selectedRecord.per_qty_cost)}
                </span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Discount</span>
                <span className="text-[#8b622a] font-bold">
                  {selectedRecord.discount_percent}%
                </span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">GST</span>
                <span className="text-[#776b5d] font-bold">
                  {selectedRecord.gst_percent}%
                </span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Paid By Account</span>
                <span className="text-[#30271f] font-semibold">
                  {selectedRecord.paid_by || '—'}
                </span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Total Expense</span>
                <strong className="font-serif text-base font-bold text-[var(--trivena-burgundy)]">
                  {formatMoney(selectedRecord.total_expense)}
                </strong>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsViewModalOpen(false);
                  setSelectedRecord(null);
                }}
                className="px-5 py-2 bg-[var(--trivena-burgundy)] text-white font-bold rounded-xl text-xs hover:bg-[var(--trivena-burgundy-dark)] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={async () => {
          if (deleteTargetId) {
            await deleteExpenseRecord(deleteTargetId);
            setDeleteTargetId(null);
          }
        }}
        title="Delete Expense Record"
        message="Are you sure you want to delete this expense record? This action cannot be undone."
        confirmLabel="Delete Expense"
        isDestructive={true}
      />
    </div>
  );
};
