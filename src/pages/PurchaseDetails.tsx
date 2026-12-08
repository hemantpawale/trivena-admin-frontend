import React, { useState, useRef, useMemo } from 'react';
import {
  Upload,
  Download,
  Plus,
  Edit2,
  Trash2,
  Eye,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle,
  Filter,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { PageHeader } from '../components/ui/PageHeader';
import { DataTable, Column, QuickFilterTab } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Product, ExpenseItem } from '../types';
import { formatMoney, formatDate } from '../lib/formatters';
import {
  parsePurchaseExcel,
  downloadPurchaseTemplate,
  exportProductsToExcel,
  ParsedPurchaseRow,
} from '../lib/excel';

export const PurchaseDetails: React.FC = () => {
  const {
    products,
    addProduct,
    addProductsBatch,
    updateProduct,
    deleteProduct,
    deleteProductsBulk,
    patterns,
    colors,
    productTypes,
    vendors,
    defaultExpenseHeads,
    sellingRecords,
  } = useData();

  const { success, error } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Active item for view/edit
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Single Product Form state
  const [formData, setFormData] = useState({
    sku: '',
    code: '',
    product: 'Saree',
    product_type: '',
    pattern: '',
    color: '',
    vendor: '',
    city: 'Pune',
    purchase_price: '',
  });

  // Filter dropdown state
  const [selectedVendorFilter, setSelectedVendorFilter] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('');

  // Excel Import Pending State
  const [pendingImport, setPendingImport] = useState<{
    rows: ParsedPurchaseRow[];
    totalRows: number;
    duplicateRows: number;
    fileName: string;
    sheetName: string;
  } | null>(null);

  // Import Expenses Configuration State
  const [importExpenses, setImportExpenses] = useState<ExpenseItem[]>(defaultExpenseHeads);

  const soldCodeSet = useMemo(
    () => new Set(sellingRecords.map((s) => s.code.toUpperCase())),
    [sellingRecords]
  );

  // Quick Filter Tabs
  const quickFilterTabs: QuickFilterTab[] = useMemo(() => {
    const total = products.length;
    const soldCount = products.filter((p) => soldCodeSet.has(p.code.toUpperCase())).length;
    const inStockCount = total - soldCount;

    return [
      { id: 'all', label: 'All Sarees', count: total, predicate: () => true },
      {
        id: 'stock',
        label: 'In Stock',
        count: inStockCount,
        predicate: (p: Product) => !soldCodeSet.has(p.code.toUpperCase()),
      },
      {
        id: 'sold',
        label: 'Sold',
        count: soldCount,
        predicate: (p: Product) => soldCodeSet.has(p.code.toUpperCase()),
      },
    ];
  }, [products, soldCodeSet]);

  // Filtered by custom dropdowns
  const displayProducts = useMemo(() => {
    return products.filter((p) => {
      const matchVendor = !selectedVendorFilter || p.vendor === selectedVendorFilter;
      const matchType = !selectedTypeFilter || p.product_type === selectedTypeFilter;
      return matchVendor && matchType;
    });
  }, [products, selectedVendorFilter, selectedTypeFilter]);

  // Unique lists for filters
  const uniqueVendors = Array.from(new Set(products.map((p) => p.vendor).filter(Boolean)));
  const uniqueTypes = Array.from(new Set(products.map((p) => p.product_type).filter(Boolean)));

  // Handle Excel File Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const buffer = event.target?.result as ArrayBuffer;
        const existingCodes = new Set(products.map((p) => p.code.toLowerCase()));
        const result = parsePurchaseExcel(buffer, existingCodes);

        if (result.rows.length === 0) {
          error(
            `Found ${result.totalRows} rows, but all product codes already exist in inventory!`
          );
          return;
        }

        setPendingImport({
          rows: result.rows,
          totalRows: result.totalRows,
          duplicateRows: result.duplicateRows,
          fileName: file.name,
          sheetName: result.sheetName,
        });
        setImportExpenses([...defaultExpenseHeads]);
        setIsImportModalOpen(true);
      } catch (err: any) {
        error(err.message || 'Failed to parse Excel file.');
      }
    };
    reader.readAsArrayBuffer(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Calculate import expenses per saree
  const perSareeExpense = useMemo(() => {
    return importExpenses.reduce((sum, item) => sum + Number(item.value || 0), 0);
  }, [importExpenses]);

  const batchTotalExpense = useMemo(() => {
    return (pendingImport?.rows.length || 0) * perSareeExpense;
  }, [pendingImport, perSareeExpense]);

  // Confirm Excel Import
  const handleConfirmImport = async () => {
    if (!pendingImport) return;
    const itemsToImport = pendingImport.rows.map((row) => ({
      sku: row.sku || '',
      code: row.code,
      product: row.product || 'Saree',
      product_type: row.type || '',
      pattern: row.pattern || '',
      color: row.color || '',
      vendor: row.vendor || '',
      city: row.city || 'Pune',
      purchase_price: row.purchase,
      expense_snapshot: perSareeExpense,
      expense_breakdown: importExpenses,
    }));

    const importedCount = await addProductsBatch(itemsToImport);
    if (importedCount > 0) {
      setIsImportModalOpen(false);
      setPendingImport(null);
    }
  };

  // Single Product Submit
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code.trim()) {
      error('Saree Code is required.');
      return;
    }
    const purchaseNum = parseFloat(formData.purchase_price) || 0;
    const ok = await addProduct({
      sku: formData.sku.trim(),
      code: formData.code.trim(),
      product: formData.product || 'Saree',
      product_type: formData.product_type,
      pattern: formData.pattern,
      color: formData.color,
      vendor: formData.vendor,
      city: formData.city,
      purchase_price: purchaseNum,
      expense_snapshot: defaultExpenseHeads.reduce((s, x) => s + x.value, 0),
      expense_breakdown: defaultExpenseHeads,
    });

    if (ok) {
      setIsAddModalOpen(false);
      setFormData({
        sku: '',
        code: '',
        product: 'Saree',
        product_type: '',
        pattern: '',
        color: '',
        vendor: '',
        city: 'Pune',
        purchase_price: '',
      });
    }
  };

  // Edit Product Submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const ok = await updateProduct(selectedProduct.id, {
      sku: formData.sku.trim(),
      code: formData.code.trim(),
      product: formData.product,
      product_type: formData.product_type,
      pattern: formData.pattern,
      color: formData.color,
      vendor: formData.vendor,
      city: formData.city,
      purchase_price: parseFloat(formData.purchase_price) || 0,
    });
    if (ok) {
      setIsEditModalOpen(false);
      setSelectedProduct(null);
    }
  };

  const openEditModal = (prod: Product) => {
    setSelectedProduct(prod);
    setFormData({
      sku: prod.sku,
      code: prod.code,
      product: prod.product,
      product_type: prod.product_type,
      pattern: prod.pattern,
      color: prod.color,
      vendor: prod.vendor,
      city: prod.city,
      purchase_price: String(prod.purchase_price),
    });
    setIsEditModalOpen(true);
  };

  const openViewModal = (prod: Product) => {
    setSelectedProduct(prod);
    setIsViewModalOpen(true);
  };

  // Table Columns Definition
  const columns: Column<Product>[] = [
    {
      key: 'code',
      header: 'Code',
      sortable: true,
      render: (p) => <span className="font-bold text-[var(--trivena-burgundy)]">{p.code}</span>,
    },
    { key: 'sku', header: 'SKU', sortable: true },
    { key: 'product_type', header: 'Type', sortable: true },
    { key: 'pattern', header: 'Pattern', sortable: true },
    { key: 'color', header: 'Color', sortable: true },
    { key: 'vendor', header: 'Vendor', sortable: true },
    {
      key: 'purchase_price',
      header: 'Purchase',
      sortable: true,
      render: (p) => formatMoney(p.purchase_price),
    },
    {
      key: 'expense_snapshot',
      header: 'Expenses',
      render: (p) => formatMoney(p.expense_snapshot),
    },
    {
      key: 'landing_cost',
      header: 'Landing Cost',
      render: (p) => (
        <strong className="text-[#2a1519] font-semibold">
          {formatMoney(p.purchase_price + p.expense_snapshot)}
        </strong>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => {
        const isSold = soldCodeSet.has(p.code.toUpperCase());
        return (
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
              isSold ? 'bg-[#fef6e7] text-[#8b622a]' : 'bg-[#eaf4ed] text-[#287447]'
            }`}
          >
            {isSold ? 'Sold' : 'In Stock'}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div className="flex items-center gap-1">
          <button
            onClick={() => openViewModal(p)}
            className="p-1 rounded text-[#8a7376] hover:text-[var(--trivena-burgundy)] hover:bg-[#faf4f2]"
            title="View Details"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => openEditModal(p)}
            className="p-1 rounded text-[#8a7376] hover:text-[var(--trivena-rose)] hover:bg-[#faf4f2]"
            title="Edit Saree"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setDeleteTargetId(p.id)}
            className="p-1 rounded text-[#8a7376] hover:text-[#9b1c1c] hover:bg-[#fdf2f2]"
            title="Delete Saree"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".xlsx, .xls"
        className="hidden"
      />

      {/* Header */}
      <PageHeader
        eyebrow="Inventory"
        title="Purchase details"
        description="Manage your inventory acquisitions. Import saree workbooks via Excel, configure per-piece expenses, and track stock availability."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 bg-white border border-[var(--trivena-border)] hover:border-[var(--trivena-gold)] text-[13px] font-medium text-[var(--trivena-text-primary)] rounded-[8px] shadow-[0_1px_2px_rgba(43,26,18,0.06)] transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[var(--trivena-maroon)]" />
              <span>Import Excel</span>
            </button>
            <button
              type="button"
              onClick={downloadPurchaseTemplate}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 bg-white border border-[var(--trivena-border)] hover:border-[var(--trivena-gold)] text-[13px] font-medium text-[var(--trivena-text-primary)] rounded-[8px] shadow-[0_1px_2px_rgba(43,26,18,0.06)] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[var(--trivena-text-muted-aa)]" />
              <span className="hidden sm:inline">Template</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-4 py-2 bg-[var(--trivena-maroon)] hover:bg-[var(--trivena-maroon-hover)] text-[13px] font-medium text-white rounded-[8px] shadow-[0_1px_2px_rgba(43,26,18,0.06)] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[var(--trivena-gold-light)]" />
              <span>Register sarees</span>
            </button>
          </div>
        }
      />

      {/* Main Data Table with Smart Filter Tabs and Dropdowns */}
      <DataTable
        data={displayProducts}
        columns={columns}
        keyExtractor={(p) => p.id}
        onBulkDelete={deleteProductsBulk}
        onExportExcel={() => exportProductsToExcel(products)}
        searchPlaceholder="Search by Code, SKU, Type, Vendor, City..."
        emptyMessage="No saree purchases matching your filters. Upload an Excel workbook or add your first saree."
        emptyState={
          <EmptyState
            title="No stock recorded yet"
            description="Upload an Excel workbook or register your first saree purchase to start building inventory."
            actionLabel="Register sarees"
            onAction={() => setIsAddModalOpen(true)}
            secondaryActionLabel="Import Excel"
            onSecondaryAction={() => fileInputRef.current?.click()}
          />
        }
        quickFilterTabs={quickFilterTabs}
        customFilterComponent={
          <div className="flex items-center gap-2">
            {uniqueVendors.length > 0 && (
              <select
                value={selectedVendorFilter}
                onChange={(e) => setSelectedVendorFilter(e.target.value)}
                className="bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-2.5 py-1 text-xs font-medium text-[#2a1519] outline-hidden cursor-pointer"
              >
                <option value="">All Vendors</option>
                {uniqueVendors.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            )}

            {uniqueTypes.length > 0 && (
              <select
                value={selectedTypeFilter}
                onChange={(e) => setSelectedTypeFilter(e.target.value)}
                className="bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-2.5 py-1 text-xs font-medium text-[#2a1519] outline-hidden cursor-pointer"
              >
                <option value="">All Types</option>
                {uniqueTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            )}
          </div>
        }
      />

      {/* MODAL 1: Add Saree */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Saree Purchase"
        subtitle="Register an individual saree into your active inventory."
        maxWidth="lg"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">
                Saree Code <span className="text-[#9b1c1c]">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g. TRIS105"
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-semibold focus:outline-hidden focus:border-[var(--trivena-burgundy)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">SKU</label>
              <input
                type="text"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                placeholder="e.g. TRSATIPE01"
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-medium focus:outline-hidden focus:border-[var(--trivena-burgundy)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">Product Type</label>
              <input
                type="text"
                list="typeOptions"
                value={formData.product_type}
                onChange={(e) => setFormData({ ...formData, product_type: e.target.value })}
                placeholder="Select or enter type"
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-medium focus:outline-hidden focus:border-[var(--trivena-burgundy)]"
              />
              <datalist id="typeOptions">
                {productTypes.map((t) => (
                  <option key={t.id} value={t.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">Pattern</label>
              <input
                type="text"
                list="patternOptions"
                value={formData.pattern}
                onChange={(e) => setFormData({ ...formData, pattern: e.target.value })}
                placeholder="Select or enter pattern"
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-medium focus:outline-hidden focus:border-[var(--trivena-burgundy)]"
              />
              <datalist id="patternOptions">
                {patterns.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">Color</label>
              <input
                type="text"
                list="colorOptions"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                placeholder="Select or enter color"
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-medium focus:outline-hidden focus:border-[var(--trivena-burgundy)]"
              />
              <datalist id="colorOptions">
                {colors.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">Vendor</label>
              <input
                type="text"
                list="vendorOptions"
                value={formData.vendor}
                onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                placeholder="Select or enter vendor"
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-medium focus:outline-hidden focus:border-[var(--trivena-burgundy)]"
              />
              <datalist id="vendorOptions">
                {vendors.map((v) => (
                  <option key={v.id} value={v.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">City</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="City"
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-medium focus:outline-hidden focus:border-[var(--trivena-burgundy)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">
                Purchase Price (₹) <span className="text-[#9b1c1c]">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={formData.purchase_price}
                onChange={(e) => setFormData({ ...formData, purchase_price: e.target.value })}
                placeholder="0.00"
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-semibold focus:outline-hidden focus:border-[var(--trivena-burgundy)]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#ede4db]">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#2a1519] bg-[#f7f4ef] hover:bg-[#ede4db]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold bg-[var(--trivena-burgundy)] text-white hover:bg-[var(--trivena-burgundy-dark)]"
            >
              Save Product
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: Edit Saree */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Saree Details"
        subtitle={`Updating information for ${selectedProduct?.code}`}
        maxWidth="lg"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">Saree Code</label>
              <input
                type="text"
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">SKU</label>
              <input
                type="text"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">Product Type</label>
              <input
                type="text"
                value={formData.product_type}
                onChange={(e) => setFormData({ ...formData, product_type: e.target.value })}
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">Pattern</label>
              <input
                type="text"
                value={formData.pattern}
                onChange={(e) => setFormData({ ...formData, pattern: e.target.value })}
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">Color</label>
              <input
                type="text"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">Vendor</label>
              <input
                type="text"
                value={formData.vendor}
                onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">City</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">
                Purchase Price (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={formData.purchase_price}
                onChange={(e) => setFormData({ ...formData, purchase_price: e.target.value })}
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-semibold"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#ede4db]">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#2a1519] bg-[#f7f4ef] hover:bg-[#ede4db]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold bg-[var(--trivena-burgundy)] text-white hover:bg-[var(--trivena-burgundy-dark)]"
            >
              Update Saree
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: View Saree Details */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        title="Saree Details Overview"
        subtitle={`Complete information for ${selectedProduct?.code}`}
        maxWidth="md"
      >
        {selectedProduct && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 bg-[#faf4f2] p-4 rounded-2xl border border-[#ede4db] text-xs">
              <div>
                <span className="text-[#8a7376] block">Product Code:</span>
                <strong className="text-base text-[var(--trivena-burgundy)] font-serif">
                  {selectedProduct.code}
                </strong>
              </div>
              <div>
                <span className="text-[#8a7376] block">SKU:</span>
                <strong className="text-sm text-[#2a1519]">{selectedProduct.sku || '—'}</strong>
              </div>
              <div>
                <span className="text-[#8a7376] block">Product Type:</span>
                <span className="font-medium text-[#2a1519]">
                  {selectedProduct.product_type || '—'}
                </span>
              </div>
              <div>
                <span className="text-[#8a7376] block">Pattern / Design:</span>
                <span className="font-medium text-[#2a1519]">{selectedProduct.pattern || '—'}</span>
              </div>
              <div>
                <span className="text-[#8a7376] block">Color:</span>
                <span className="font-medium text-[#2a1519]">{selectedProduct.color || '—'}</span>
              </div>
              <div>
                <span className="text-[#8a7376] block">Vendor:</span>
                <span className="font-medium text-[#2a1519]">{selectedProduct.vendor || '—'}</span>
              </div>
              <div>
                <span className="text-[#8a7376] block">City:</span>
                <span className="font-medium text-[#2a1519]">{selectedProduct.city || '—'}</span>
              </div>
              <div>
                <span className="text-[#8a7376] block">Date Added:</span>
                <span className="font-medium text-[#2a1519]">
                  {formatDate(selectedProduct.created_at)}
                </span>
              </div>
            </div>

            <div className="border border-[#ede4db] rounded-2xl p-4 bg-white space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#8a7376]">Purchase Price:</span>
                <strong className="text-[#2a1519]">
                  {formatMoney(selectedProduct.purchase_price)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8a7376]">Expense Snapshot:</span>
                <span className="text-[#2a1519]">
                  +{formatMoney(selectedProduct.expense_snapshot)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#ede4db] font-serif font-bold text-sm text-[var(--trivena-burgundy)]">
                <span>Total Landing Cost:</span>
                <span>
                  {formatMoney(
                    selectedProduct.purchase_price + selectedProduct.expense_snapshot
                  )}
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsViewModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#2a1519] bg-[#f7f4ef] hover:bg-[#ede4db]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL 4: Import Expenses Configuration Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false);
          setPendingImport(null);
        }}
        title="Confirm Purchase Expenses for Upload"
        subtitle="Review uploaded file stats and configure per-saree expenses before database import."
        maxWidth="2xl"
      >
        {pendingImport && (
          <div className="space-y-4">
            <div className="bg-[#faf4f2] p-3 rounded-2xl border border-[#ede4db] text-xs flex flex-wrap gap-4 text-[#8a7376]">
              <div>
                File: <strong className="text-[var(--trivena-burgundy)]">{pendingImport.fileName}</strong>
              </div>
              <div>
                Total in File: <strong className="text-[var(--trivena-burgundy)]">{pendingImport.totalRows}</strong>
              </div>
              <div>
                New to Import:{' '}
                <strong className="text-[#287447]">{pendingImport.rows.length}</strong>
              </div>
              {pendingImport.duplicateRows > 0 && (
                <div>
                  Duplicates Skipped:{' '}
                  <strong className="text-[#9b1c1c]">{pendingImport.duplicateRows}</strong>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-[var(--trivena-burgundy)] block">
                Expense Heads (Applied to each of {pendingImport.rows.length} sarees)
              </span>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {importExpenses.map((exp, idx) => (
                  <div key={exp.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={exp.name}
                      onChange={(e) => {
                        const next = [...importExpenses];
                        next[idx].name = e.target.value;
                        setImportExpenses(next);
                      }}
                      placeholder="Expense Name (e.g. Tag, Bag, Shipping)"
                      className="flex-1 bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-1.5 text-xs text-[#2a1519]"
                    />
                    <div className="w-28 relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#8a7376]">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={exp.value}
                        onChange={(e) => {
                          const next = [...importExpenses];
                          next[idx].value = parseFloat(e.target.value) || 0;
                          setImportExpenses(next);
                        }}
                        className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl pl-6 pr-2 py-1.5 text-xs font-semibold text-[var(--trivena-burgundy)]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setImportExpenses(importExpenses.filter((_, i) => i !== idx))
                      }
                      className="p-1.5 text-[#8a7376] hover:text-[#9b1c1c]"
                      title="Remove Head"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setImportExpenses([
                    ...importExpenses,
                    { id: 'custom_' + Date.now(), name: 'Branding', value: 0 },
                  ])
                }
                className="text-xs font-bold text-[var(--trivena-burgundy)] hover:text-[var(--trivena-burgundy-dark)] flex items-center gap-1 mt-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Expense Field
              </button>
            </div>

            <div className="bg-[#fcfbf9] border border-[#ede4db] rounded-2xl p-3 flex items-center justify-between">
              <div>
                <span className="text-xs text-[#8a7376] block">
                  Total Expenses / Saree
                </span>
                <span className="text-[11px] text-[#8a7376]">
                  Applied to each imported item
                </span>
              </div>
              <strong className="font-serif text-xl text-[var(--trivena-burgundy)]">
                {formatMoney(perSareeExpense)}
              </strong>
            </div>

            <div className="flex items-center justify-between text-xs text-[#8a7376] px-1">
              <span>Total for batch ({pendingImport.rows.length} sarees × expenses):</span>
              <strong className="text-[var(--trivena-burgundy)]">{formatMoney(batchTotalExpense)}</strong>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#ede4db]">
              <button
                type="button"
                onClick={() => {
                  setIsImportModalOpen(false);
                  setPendingImport(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#2a1519] bg-[#f7f4ef] hover:bg-[#ede4db]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[var(--trivena-burgundy)] text-white hover:bg-[var(--trivena-burgundy-dark)] shadow-xs"
              >
                Confirm & Import {pendingImport.rows.length} Sarees
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) {
            deleteProduct(deleteTargetId);
            setDeleteTargetId(null);
          }
        }}
        title="Delete Saree Record"
        message="Are you sure you want to delete this saree from inventory? This action is permanent."
        confirmLabel="Delete Saree"
      />
    </div>
  );
};
