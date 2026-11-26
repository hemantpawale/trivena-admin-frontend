import React, { useState, useMemo, useRef } from 'react';
import {
  FileText,
  Receipt,
  Package,
  Wallet,
  Store,
  Upload,
  Download,
  Plus,
  Trash2,
  Edit2,
  Eye,
  FileSpreadsheet,
  Printer,
  FileDown,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Search,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { Invoice } from '../types';
import { formatMoney, formatDate } from '../lib/formatters';
import {
  downloadInvoiceTemplate,
  exportInvoicesToExcel,
  exportInvoicesToCSV,
  parseInvoiceExcel,
  ParsedInvoiceRow,
} from '../lib/excel';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export const InvoicePage: React.FC = () => {
  const { invoices, addInvoice, addInvoicesBatch, updateInvoice, deleteInvoice, deleteInvoicesBulk } =
    useData();
  const { success, error } = useToast();

  const excelInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVendorFilter, setSelectedVendorFilter] = useState('');
  const [dateRangeFilter, setDateRangeFilter] = useState<'all' | '30' | '90'>('all');

  // Multi-selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Excel Pending Import State
  const [pendingExcelRows, setPendingExcelRows] = useState<ParsedInvoiceRow[] | null>(null);
  const [pendingExcelMeta, setPendingExcelMeta] = useState<{ fileName: string; sheetName: string } | null>(null);

  // OCR Scan State
  const [isOcrScanning, setIsOcrScanning] = useState(false);
  const [ocrStatusText, setOcrStatusText] = useState('Choose an invoice image or PDF to begin.');
  const [ocrReviewData, setOcrReviewData] = useState<any | null>(null);
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string | null>(null);

  // Form State for Add / Edit
  const [formData, setFormData] = useState({
    vendor: '',
    description: '',
    hsn_number: '5208',
    product_type: 'Saree',
    buying_quantity: '1',
    per_qty_cost: '',
    discount_percent: '0',
    gst_percent: '5',
    delivery_charges: '0',
    total_amount: '',
    paid_by: 'Bank Transfer',
    invoice_number: '',
    invoice_date: new Date().toISOString().slice(0, 10),
    attachment_url: '',
  });

  // Calculate dynamic live total for Form
  const liveComputedTotal = useMemo(() => {
    const qty = parseFloat(formData.buying_quantity) || 0;
    const cost = parseFloat(formData.per_qty_cost) || 0;
    const sub = qty * cost;
    const discount = (sub * (parseFloat(formData.discount_percent) || 0)) / 100;
    const taxable = sub - discount;
    const gst = (taxable * (parseFloat(formData.gst_percent) || 0)) / 100;
    const delivery = parseFloat(formData.delivery_charges) || 0;
    return Math.max(0, taxable + gst + delivery);
  }, [
    formData.buying_quantity,
    formData.per_qty_cost,
    formData.discount_percent,
    formData.gst_percent,
    formData.delivery_charges,
  ]);

  // Overall Statistics
  const totalQty = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + (Number(inv.buying_quantity) || 0), 0);
  }, [invoices]);

  const totalBuyingCost = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + (Number(inv.total_amount) || 0), 0);
  }, [invoices]);

  const uniqueVendors = useMemo(() => {
    const set = new Set(invoices.map((inv) => inv.vendor).filter(Boolean));
    return Array.from(set).sort();
  }, [invoices]);

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const cutoffTime =
      dateRangeFilter === '30'
        ? Date.now() - 30 * 86400000
        : dateRangeFilter === '90'
        ? Date.now() - 90 * 86400000
        : 0;

    return invoices.filter((inv) => {
      const matchVendor = !selectedVendorFilter || inv.vendor === selectedVendorFilter;
      const matchQuery =
        !query ||
        inv.vendor.toLowerCase().includes(query) ||
        (inv.description && inv.description.toLowerCase().includes(query)) ||
        (inv.hsn_number && inv.hsn_number.toLowerCase().includes(query)) ||
        (inv.product_type && inv.product_type.toLowerCase().includes(query)) ||
        (inv.invoice_number && inv.invoice_number.toLowerCase().includes(query)) ||
        (inv.paid_by && inv.paid_by.toLowerCase().includes(query));

      let matchDate = true;
      if (cutoffTime > 0) {
        const itemTime = new Date(inv.invoice_date).getTime();
        matchDate = !isNaN(itemTime) && itemTime >= cutoffTime;
      }

      return matchVendor && matchQuery && matchDate;
    });
  }, [invoices, searchQuery, selectedVendorFilter, dateRangeFilter]);

  // Selection handlers
  const isAllSelected =
    filteredInvoices.length > 0 &&
    filteredInvoices.every((inv) => selectedIds.includes(inv.id));

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredInvoices.map((inv) => inv.id));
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
    await deleteInvoicesBulk(selectedIds);
    setSelectedIds([]);
    setIsBulkDeleting(false);
  };

  // Excel Import Handler
  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const buffer = ev.target?.result as ArrayBuffer;
        const parsed = parseInvoiceExcel(buffer, file.name);
        if (!parsed.rows.length) {
          error(`No invoice line items found in "${file.name}".`);
          return;
        }
        setPendingExcelRows(parsed.rows);
        setPendingExcelMeta({ fileName: file.name, sheetName: parsed.sheetName });
        success(`Read ${parsed.rows.length} rows from "${parsed.sheetName}". Please review before importing.`);
      } catch (err: any) {
        error(`Failed to parse Excel: ${err.message}`);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleConfirmExcelImport = async () => {
    if (!pendingExcelRows?.length) return;
    const toImport = pendingExcelRows.map((r) => ({
      vendor: r.vendor,
      description: r.description,
      hsn_number: r.hsn_number,
      product_type: r.product_type,
      buying_quantity: r.buying_quantity,
      per_qty_cost: r.per_qty_cost,
      discount_percent: r.discount_percent,
      gst_percent: r.gst_percent,
      delivery_charges: r.delivery_charges,
      total_amount: r.total_amount,
      paid_by: r.paid_by,
      invoice_number: r.invoice_number,
      invoice_date: r.invoice_date,
      payment_status: 'Paid' as const,
      source_file: pendingExcelMeta?.fileName,
      source_sheet: pendingExcelMeta?.sheetName,
    }));

    await addInvoicesBatch(toImport);
    setPendingExcelRows(null);
    setPendingExcelMeta(null);
  };

  // OCR Handler (using Tesseract or standard client scanning)
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      error('Please upload JPG, PNG, WEBP or PDF.');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setOcrPreviewUrl(previewUrl);
    setIsOcrScanning(true);
    setOcrStatusText('Extracting text and details from invoice…');

    try {
      // Lazy load tesseract.js
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng');
      const ret = await worker.recognize(file);
      const text = ret.data.text || '';
      await worker.terminate();

      // Parse OCR text
      const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
      const allText = lines.join(' ');

      let vendor = '';
      for (const line of lines.slice(0, 10)) {
        const clean = line.replace(/\b(BILL\s*\/\s*CHALLAN|CASH\s*MEMO|TAX\s*INVOICE|INVOICE)\b/gi, '').trim();
        if (clean.length >= 4 && /[A-Za-z]{3}/.test(clean) && !/(^no\.?\s*\d|gst|date|phone|mobile|pin\s*code)/i.test(clean) && !/^\d/.test(clean)) {
          vendor = clean;
          break;
        }
      }

      const invNoMatch = allText.match(/(?:bill|invoice|inv|no\.?)\s*[:#.-]?\s*(\d{2,}[A-Z0-9\/-]*)/i);
      const hsnMatch = allText.match(/\b(?:HSN\s*(?:NO)?\s*[:.-]?\s*)?(\d{4,8})\b/i);
      const amountMatch = allText.match(/(?:grand\s*total|net\s*amount|total\s*payable|bill\s*amount|total)\s*[:\- ]*₹?\s*([\d,]+(?:\.\d{1,2})?)/i);
      const grandTotal = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) || 0 : 0;

      setOcrReviewData({
        vendor: vendor || 'Vendor Name',
        description: 'Saree Invoice Line Items',
        hsn_number: hsnMatch ? hsnMatch[1] : '5208',
        product_type: 'Saree',
        buying_quantity: 1,
        per_qty_cost: grandTotal || 0,
        discount_percent: 0,
        gst_percent: 5,
        delivery_charges: 0,
        total_amount: grandTotal || 0,
        paid_by: 'Bank Transfer',
        invoice_number: invNoMatch ? invNoMatch[1] : `INV-${Date.now().toString().slice(-6)}`,
        invoice_date: new Date().toISOString().slice(0, 10),
        attachment_url: previewUrl,
        raw_text: text,
      });

      setOcrStatusText('Invoice scanned successfully! Please review.');
      success('Invoice scanned! Please review details before saving.');
    } catch (err: any) {
      setOcrStatusText('Could not automatically parse text. You can still enter details manually.');
      // Fallback review data with preview attached
      setOcrReviewData({
        vendor: '',
        description: 'Saree Purchase Lot',
        hsn_number: '5208',
        product_type: 'Saree',
        buying_quantity: 1,
        per_qty_cost: 0,
        discount_percent: 0,
        gst_percent: 5,
        delivery_charges: 0,
        total_amount: 0,
        paid_by: 'Bank Transfer',
        invoice_number: `INV-${Date.now().toString().slice(-6)}`,
        invoice_date: new Date().toISOString().slice(0, 10),
        attachment_url: previewUrl,
        raw_text: '',
      });
    } finally {
      setIsOcrScanning(false);
      e.target.value = '';
    }
  };

  const handleSaveOcrInvoice = async () => {
    if (!ocrReviewData) return;
    if (!ocrReviewData.vendor.trim()) {
      error('Vendor is required.');
      return;
    }
    await addInvoice({
      vendor: ocrReviewData.vendor.trim(),
      description: ocrReviewData.description.trim(),
      hsn_number: ocrReviewData.hsn_number.trim(),
      product_type: ocrReviewData.product_type.trim(),
      buying_quantity: parseFloat(ocrReviewData.buying_quantity) || 1,
      per_qty_cost: parseFloat(ocrReviewData.per_qty_cost) || 0,
      discount_percent: parseFloat(ocrReviewData.discount_percent) || 0,
      gst_percent: parseFloat(ocrReviewData.gst_percent) || 0,
      delivery_charges: parseFloat(ocrReviewData.delivery_charges) || 0,
      total_amount: parseFloat(ocrReviewData.total_amount) || 0,
      paid_by: ocrReviewData.paid_by.trim(),
      invoice_number: ocrReviewData.invoice_number.trim(),
      invoice_date: ocrReviewData.invoice_date,
      payment_status: 'Paid',
      attachment_url: ocrReviewData.attachment_url,
    });
    setOcrReviewData(null);
    setOcrPreviewUrl(null);
    setOcrStatusText('Choose an invoice image or PDF to begin.');
  };

  // Add / Edit Modal Submit
  const handleOpenAdd = () => {
    setFormData({
      vendor: '',
      description: '',
      hsn_number: '5208',
      product_type: 'Saree',
      buying_quantity: '1',
      per_qty_cost: '',
      discount_percent: '0',
      gst_percent: '5',
      delivery_charges: '0',
      total_amount: '',
      paid_by: 'Bank Transfer',
      invoice_number: '',
      invoice_date: new Date().toISOString().slice(0, 10),
      attachment_url: '',
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setFormData({
      vendor: inv.vendor,
      description: inv.description || '',
      hsn_number: inv.hsn_number || '5208',
      product_type: inv.product_type || 'Saree',
      buying_quantity: String(inv.buying_quantity),
      per_qty_cost: String(inv.per_qty_cost),
      discount_percent: String(inv.discount_percent),
      gst_percent: String(inv.gst_percent),
      delivery_charges: String(inv.delivery_charges),
      total_amount: String(inv.total_amount),
      paid_by: inv.paid_by || 'Bank Transfer',
      invoice_number: inv.invoice_number || '',
      invoice_date: inv.invoice_date,
      attachment_url: inv.attachment_url || '',
    });
    setIsEditModalOpen(true);
  };

  const handleOpenView = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setIsViewModalOpen(true);
  };

  const handleSaveAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.vendor.trim()) {
      error('Vendor is required.');
      return;
    }
    const finalTotal = formData.total_amount
      ? parseFloat(formData.total_amount) || liveComputedTotal
      : liveComputedTotal;

    const ok = await addInvoice({
      vendor: formData.vendor.trim(),
      description: formData.description.trim(),
      hsn_number: formData.hsn_number.trim(),
      product_type: formData.product_type.trim(),
      buying_quantity: parseFloat(formData.buying_quantity) || 1,
      per_qty_cost: parseFloat(formData.per_qty_cost) || 0,
      discount_percent: parseFloat(formData.discount_percent) || 0,
      gst_percent: parseFloat(formData.gst_percent) || 0,
      delivery_charges: parseFloat(formData.delivery_charges) || 0,
      total_amount: finalTotal,
      paid_by: formData.paid_by.trim(),
      invoice_number: formData.invoice_number.trim(),
      invoice_date: formData.invoice_date,
      payment_status: 'Paid',
      attachment_url: formData.attachment_url,
    });
    if (ok) setIsAddModalOpen(false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    if (!formData.vendor.trim()) {
      error('Vendor is required.');
      return;
    }
    const finalTotal = formData.total_amount
      ? parseFloat(formData.total_amount) || liveComputedTotal
      : liveComputedTotal;

    const ok = await updateInvoice(selectedInvoice.id, {
      vendor: formData.vendor.trim(),
      description: formData.description.trim(),
      hsn_number: formData.hsn_number.trim(),
      product_type: formData.product_type.trim(),
      buying_quantity: parseFloat(formData.buying_quantity) || 1,
      per_qty_cost: parseFloat(formData.per_qty_cost) || 0,
      discount_percent: parseFloat(formData.discount_percent) || 0,
      gst_percent: parseFloat(formData.gst_percent) || 0,
      delivery_charges: parseFloat(formData.delivery_charges) || 0,
      total_amount: finalTotal,
      paid_by: formData.paid_by.trim(),
      invoice_number: formData.invoice_number.trim(),
      invoice_date: formData.invoice_date,
    });
    if (ok) {
      setIsEditModalOpen(false);
      setSelectedInvoice(null);
    }
  };

  const handlePrint = () => {
    if (!invoices.length) {
      error('No invoice records to print.');
      return;
    }
    window.print();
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
            Invoice
          </h1>
          <p className="text-xs sm:text-sm text-[#776b5d] mt-1">
            Upload your Saree Invoice worksheet, import purchase invoice details and manage invoice records.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-5 py-2.5 bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] text-white font-bold rounded-xl text-xs sm:text-sm transition shadow-xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Invoice Record</span>
        </button>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Invoice Records */}
        <div className="bg-white border border-[#e9e1d5] rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#776b5d] block">
              Invoice Records
            </span>
            <strong className="text-2xl font-serif font-bold text-[var(--trivena-burgundy)] block mt-1">
              {invoices.length}
            </strong>
            <small className="text-[11px] text-[#a09485]">
              Imported invoice line items
            </small>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#faf6ee] text-[var(--trivena-burgundy)] flex items-center justify-center border border-[#eadcc3]">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Buying Quantity */}
        <div className="bg-white border border-[#e9e1d5] rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#776b5d] block">
              Buying Quantity
            </span>
            <strong className="text-2xl font-serif font-bold text-[var(--trivena-burgundy)] block mt-1">
              {totalQty.toLocaleString('en-IN')}
            </strong>
            <small className="text-[11px] text-[#a09485]">
              Total quantity from invoices
            </small>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#faf6ee] text-[var(--trivena-gold)] flex items-center justify-center border border-[#eadcc3]">
            <Package className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Total Buying Cost */}
        <div className="bg-white border border-[#e9e1d5] rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#776b5d] block">
              Total Buying Cost
            </span>
            <strong className="text-2xl font-serif font-bold text-[var(--trivena-burgundy)] block mt-1">
              {formatMoney(totalBuyingCost)}
            </strong>
            <small className="text-[11px] text-[#a09485]">
              As recorded in uploaded invoices
            </small>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#faf6ee] text-[var(--trivena-burgundy)] flex items-center justify-center border border-[#eadcc3]">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4: Vendors */}
        <div className="bg-white border border-[#e9e1d5] rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#776b5d] block">
              Vendors
            </span>
            <strong className="text-2xl font-serif font-bold text-[var(--trivena-burgundy)] block mt-1">
              {uniqueVendors.length}
            </strong>
            <small className="text-[11px] text-[#a09485]">
              Unique invoice vendors
            </small>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#faf6ee] text-[var(--trivena-gold)] flex items-center justify-center border border-[#eadcc3]">
            <Store className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2 Side-by-Side Upload Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left Panel: Upload Purchase Invoice Excel */}
        <div className="bg-white border border-[#e9e1d5] rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="font-serif font-bold text-base sm:text-lg text-[var(--trivena-burgundy)]">
                Upload Purchase Invoice Excel
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#faf4ea] text-[#8b622a] border border-[#eadcc3]">
                XLSX / XLS / CSV
              </span>
            </div>
            <p className="text-xs text-[#776b5d] mb-4">
              Upload the workbook containing the <b>Saree Invoice</b> sheet. You can also upload a workbook with matching invoice columns.
            </p>

            {/* Dropzone */}
            <div
              onClick={() => excelInputRef.current?.click()}
              className="border-2 border-dashed border-[#e5ddd1] hover:border-[var(--trivena-gold)] bg-[#fdfbf7] hover:bg-[#faf6ee] transition p-6 rounded-2xl text-center flex flex-col items-center justify-center cursor-pointer mb-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-[var(--trivena-burgundy)]/10 text-[var(--trivena-burgundy)] flex items-center justify-center mb-3">
                <Upload className="w-6 h-6" />
              </div>
              <strong className="text-sm font-bold text-[#30271f] block mb-1">
                Choose your invoice workbook
              </strong>
              <p className="text-[11px] text-[#776b5d] max-w-md mb-4">
                Supported fields: Vendor, Product Description, HSN, Product Type, Buying Quantity, Per Qty Cost, Discount, GST, Delivery Charges, Total Buying Cost and Paid By Account.
              </p>
              <span className="px-5 py-2 bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] text-white font-bold rounded-xl text-xs transition shadow-xs">
                Choose File
              </span>
              <input
                ref={excelInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleExcelUpload}
                className="hidden"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-[#f0ebe3]">
            <span className="text-[11px] text-[#a09485] text-center sm:text-left">
              Your invoice records are saved in this browser on this device.
            </span>
            <button
              type="button"
              onClick={downloadInvoiceTemplate}
              className="px-3.5 py-1.5 bg-white border border-[#e5ddd1] hover:bg-[#faf6ee] text-[var(--trivena-burgundy)] font-bold rounded-xl text-xs transition cursor-pointer whitespace-nowrap"
            >
              Download Invoice Template
            </button>
          </div>
        </div>

        {/* Right Panel: Upload Invoice Image / PDF */}
        <div className="bg-white border border-[#e9e1d5] rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="font-serif font-bold text-base sm:text-lg text-[var(--trivena-burgundy)]">
                Upload Invoice Image / PDF
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#faf4ea] text-[#8b622a] border border-[#eadcc3]">
                JPG / PNG / PDF
              </span>
            </div>
            <p className="text-xs text-[#776b5d] mb-4">
              Upload JPG, PNG or PDF. OCR will extract invoice details and product lines for your review before saving.
            </p>

            {/* Scan Dropzone */}
            <div
              onClick={() => imageInputRef.current?.click()}
              className="border-2 border-dashed border-[#e5ddd1] hover:border-[var(--trivena-gold)] bg-[#fdfbf7] hover:bg-[#faf6ee] transition p-6 rounded-2xl text-center flex flex-col items-center justify-center cursor-pointer mb-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-[var(--trivena-gold)]/15 text-[#8b622a] flex items-center justify-center mb-3">
                <FileText className="w-6 h-6" />
              </div>
              <strong className="text-sm font-bold text-[#30271f] block mb-1">
                Scan purchase invoice
              </strong>
              <p className="text-[11px] text-[#776b5d] max-w-md mb-2">
                Automatic text extraction · Editable review · Original document attached to saved records
              </p>
              <span className="text-[11px] font-semibold text-[#8b622a] mb-4 block">
                {ocrStatusText}
              </span>
              <span className="px-5 py-2 bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] text-white font-bold rounded-xl text-xs transition shadow-xs">
                {isOcrScanning ? 'Scanning…' : 'Choose Image / PDF'}
              </span>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleImageUpload}
                disabled={isOcrScanning}
                className="hidden"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#f0ebe3] flex items-center justify-between">
            <span className="text-[11px] text-[#a09485]">
              Supports clear mobile photos, GST bills & vendor scans
            </span>
            {ocrPreviewUrl && (
              <span className="text-xs font-bold text-[#287447]">
                ✓ Ready for review
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Lower Main Panel: Invoice Records */}
      <section className="bg-white border border-[#e9e1d5] rounded-2xl p-6 shadow-xs">
        {/* Panel Head */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#f0ebe3]">
          <div>
            <h2 className="text-xl font-serif font-bold text-[var(--trivena-burgundy)]">
              Invoice Records
            </h2>
            <p className="text-xs text-[#776b5d] mt-0.5">
              {filteredInvoices.length} imported or manually entered records
            </p>
          </div>

          {/* Export Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => exportInvoicesToExcel(filteredInvoices)}
              className="px-3.5 py-1.5 bg-white border border-[#e5ddd1] hover:bg-[#faf6ee] text-[var(--trivena-burgundy)] font-bold rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
            <button
              type="button"
              onClick={() => exportInvoicesToCSV(filteredInvoices)}
              className="px-3.5 py-1.5 bg-white border border-[#e5ddd1] hover:bg-[#faf6ee] text-[var(--trivena-burgundy)] font-bold rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-white border border-[#e5ddd1] hover:bg-[#faf6ee] text-[var(--trivena-burgundy)] font-bold rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 py-4 border-b border-[#f0ebe3] items-center">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-[#a09485] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search vendor, invoice, product, HSN or account..."
              className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedVendorFilter}
              onChange={(e) => setSelectedVendorFilter(e.target.value)}
              className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
            >
              <option value="">All vendors</option>
              {uniqueVendors.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={dateRangeFilter}
              onChange={(e) => setDateRangeFilter(e.target.value as any)}
              className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
            >
              <option value="all">All dates</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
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
            {filteredInvoices.length} records
          </span>
        </div>

        {/* 14-Column Register Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#fcfaf6] border-b border-[#e9e1d5] text-[#776b5d] font-bold">
                <th className="py-3 px-3 w-8"></th>
                <th className="py-3 px-3">SR. NO.</th>
                <th className="py-3 px-3">VENDOR</th>
                <th className="py-3 px-3">PRODUCT DESCRIPTION</th>
                <th className="py-3 px-3">HSN NO</th>
                <th className="py-3 px-3">PRODUCT TYPE</th>
                <th className="py-3 px-3 text-right">BUYING QTY</th>
                <th className="py-3 px-3 text-right">PER QTY COST</th>
                <th className="py-3 px-3 text-right">DISCOUNT %</th>
                <th className="py-3 px-3 text-right">GST %</th>
                <th className="py-3 px-3 text-right">DELIVERY CHARGES</th>
                <th className="py-3 px-3 text-right">TOTAL BUYING COST</th>
                <th className="py-3 px-3">PAID BY ACCOUNT</th>
                <th className="py-3 px-3 text-center">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0ebe3]">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={14} className="py-12 text-center text-[#a09485] italic">
                    No invoice records yet. Upload your Saree Invoice Excel workbook to get started.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv, idx) => {
                  const isSelected = selectedIds.includes(inv.id);
                  return (
                    <tr
                      key={inv.id}
                      className={`hover:bg-[#faf6ee]/50 transition ${
                        isSelected ? 'bg-[#faf4ea]' : ''
                      }`}
                    >
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(inv.id)}
                          className="w-4 h-4 rounded text-[var(--trivena-burgundy)] border-[#e5ddd1] focus:ring-[var(--trivena-burgundy)]"
                        />
                      </td>
                      <td className="py-3 px-3 text-[#776b5d]">{idx + 1}</td>
                      <td className="py-3 px-3 font-bold text-[var(--trivena-burgundy)]">
                        {inv.vendor}
                      </td>
                      <td className="py-3 px-3 text-[#30271f] max-w-xs truncate" title={inv.description}>
                        {inv.description || '—'}
                      </td>
                      <td className="py-3 px-3 text-[#776b5d]">
                        {inv.hsn_number || '—'}
                      </td>
                      <td className="py-3 px-3 text-[#30271f]">
                        {inv.product_type || '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-[#30271f]">
                        {inv.buying_quantity}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-[#30271f]">
                        {formatMoney(inv.per_qty_cost)}
                      </td>
                      <td className="py-3 px-3 text-right text-[#8b622a]">
                        {inv.discount_percent > 0 ? `${inv.discount_percent}%` : '—'}
                      </td>
                      <td className="py-3 px-3 text-right text-[#776b5d]">
                        {inv.gst_percent > 0 ? `${inv.gst_percent}%` : '—'}
                      </td>
                      <td className="py-3 px-3 text-right text-[#776b5d]">
                        {inv.delivery_charges > 0 ? formatMoney(inv.delivery_charges) : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-serif font-bold text-[var(--trivena-burgundy)]">
                        {formatMoney(inv.total_amount)}
                      </td>
                      <td className="py-3 px-3 text-[#776b5d]">
                        {inv.paid_by || '—'}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenView(inv)}
                            className="p-1 rounded text-[#776b5d] hover:text-[var(--trivena-burgundy)] hover:bg-[#faf6ee]"
                            title="View Record"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {inv.attachment_url && (
                            <a
                              href={inv.attachment_url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1 rounded text-[#8b622a] hover:text-[var(--trivena-burgundy)] hover:bg-[#faf6ee]"
                              title="View Attached Invoice Document"
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(inv)}
                            className="p-1 rounded text-[#776b5d] hover:text-[var(--trivena-gold)] hover:bg-[#faf6ee]"
                            title="Edit Record"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTargetId(inv.id)}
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
      </section>

      {/* MODAL 1: Add Invoice Record */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Invoice Record"
      >
        <form onSubmit={handleSaveAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Vendor *
              </label>
              <input
                type="text"
                required
                value={formData.vendor}
                onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                placeholder="e.g. Surat Textiles Ltd"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Product Description *
              </label>
              <input
                type="text"
                required
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="e.g. Pure Silk Banarasi Saree Lot"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                HSN No
              </label>
              <input
                type="text"
                value={formData.hsn_number}
                onChange={(e) => setFormData({ ...formData, hsn_number: e.target.value })}
                placeholder="5208"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Product Type
              </label>
              <input
                type="text"
                value={formData.product_type}
                onChange={(e) => setFormData({ ...formData, product_type: e.target.value })}
                placeholder="Saree"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Buying Quantity *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={formData.buying_quantity}
                onChange={(e) => setFormData({ ...formData, buying_quantity: e.target.value })}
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
                placeholder="5"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Delivery Charges (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.delivery_charges}
                onChange={(e) => setFormData({ ...formData, delivery_charges: e.target.value })}
                placeholder="0.00"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Paid By Account
              </label>
              <input
                type="text"
                value={formData.paid_by}
                onChange={(e) => setFormData({ ...formData, paid_by: e.target.value })}
                placeholder="Bank Transfer / Cash / UPI"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Invoice No
              </label>
              <input
                type="text"
                value={formData.invoice_number}
                onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })}
                placeholder="e.g. INV-2026-001"
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Invoice Date
              </label>
              <input
                type="date"
                required
                value={formData.invoice_date}
                onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>
          </div>

          {/* Dynamic Calculation Banner */}
          <div className="bg-[#faf6ee] border border-[#eadcc3] rounded-xl p-4 flex items-center justify-between">
            <span className="text-xs font-bold text-[#776b5d]">
              Calculated Total Buying Cost:
            </span>
            <strong className="font-serif font-bold text-xl text-[var(--trivena-burgundy)]">
              {formatMoney(liveComputedTotal)}
            </strong>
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
              Save Invoice Record
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: Edit Invoice Record */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedInvoice(null);
        }}
        title="Edit Invoice Record"
        maxWidth="2xl"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Vendor *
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
                Invoice / Bill No
              </label>
              <input
                type="text"
                value={formData.invoice_number}
                onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })}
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
                HSN No
              </label>
              <input
                type="text"
                value={formData.hsn_number}
                onChange={(e) => setFormData({ ...formData, hsn_number: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Product Type
              </label>
              <input
                type="text"
                value={formData.product_type}
                onChange={(e) => setFormData({ ...formData, product_type: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Buying Quantity *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={formData.buying_quantity}
                onChange={(e) => setFormData({ ...formData, buying_quantity: e.target.value })}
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

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Delivery Charges (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.delivery_charges}
                onChange={(e) => setFormData({ ...formData, delivery_charges: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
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

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Invoice No
              </label>
              <input
                type="text"
                value={formData.invoice_number}
                onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1">
                Invoice Date
              </label>
              <input
                type="date"
                required
                value={formData.invoice_date}
                onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[var(--trivena-gold)]"
              />
            </div>
          </div>

          <div className="bg-[#faf6ee] border border-[#eadcc3] rounded-xl p-4 flex items-center justify-between">
            <span className="text-xs font-bold text-[#776b5d]">
              Calculated Total Buying Cost:
            </span>
            <strong className="font-serif font-bold text-xl text-[var(--trivena-burgundy)]">
              {formatMoney(liveComputedTotal)}
            </strong>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#f0ebe3]">
            <button
              type="button"
              onClick={() => {
                setIsEditModalOpen(false);
                setSelectedInvoice(null);
              }}
              className="px-4 py-2 bg-white border border-[#e5ddd1] text-[#776b5d] font-bold rounded-xl text-xs hover:bg-[#faf6ee] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
            >
              Update Invoice Record
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: View Invoice Record */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setSelectedInvoice(null);
        }}
        title="Invoice Details"
      >
        {selectedInvoice && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#fdfbf7] p-4 rounded-xl border border-[#e5ddd1] text-xs">
              <div>
                <span className="text-[#a09485] font-semibold block">Vendor</span>
                <strong className="text-sm font-bold text-[var(--trivena-burgundy)]">
                  {selectedInvoice.vendor}
                </strong>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Invoice No</span>
                <strong className="text-sm font-bold text-[#30271f]">
                  {selectedInvoice.invoice_number || '—'}
                </strong>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Date</span>
                <strong className="text-[#30271f] font-bold">
                  {formatDate(selectedInvoice.invoice_date)}
                </strong>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Product Type</span>
                <span className="text-[#30271f] font-semibold">
                  {selectedInvoice.product_type || '—'}
                </span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">HSN No</span>
                <span className="text-[#30271f] font-semibold">
                  {selectedInvoice.hsn_number || '—'}
                </span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Quantity</span>
                <span className="text-[#30271f] font-bold">
                  {selectedInvoice.buying_quantity}
                </span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Per Qty Cost</span>
                <span className="text-[#30271f] font-bold">
                  {formatMoney(selectedInvoice.per_qty_cost)}
                </span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Discount</span>
                <span className="text-[#8b622a] font-bold">
                  {selectedInvoice.discount_percent}%
                </span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">GST</span>
                <span className="text-[#776b5d] font-bold">
                  {selectedInvoice.gst_percent}%
                </span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Delivery</span>
                <span className="text-[#776b5d] font-bold">
                  {formatMoney(selectedInvoice.delivery_charges)}
                </span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Paid By Account</span>
                <span className="text-[#30271f] font-semibold">
                  {selectedInvoice.paid_by || '—'}
                </span>
              </div>
              <div>
                <span className="text-[#a09485] font-semibold block">Total Buying Cost</span>
                <strong className="font-serif text-base font-bold text-[var(--trivena-burgundy)]">
                  {formatMoney(selectedInvoice.total_amount)}
                </strong>
              </div>
            </div>

            {selectedInvoice.description && (
              <div className="bg-[#faf6ee] p-3 rounded-xl border border-[#eadcc3] text-xs">
                <span className="text-[#776b5d] font-bold block mb-1">
                  Product Description:
                </span>
                <p className="text-[#30271f]">{selectedInvoice.description}</p>
              </div>
            )}

            {selectedInvoice.attachment_url && (
              <div className="border border-[#e5ddd1] rounded-xl p-3 bg-white">
                <span className="text-xs font-bold text-[#776b5d] block mb-2">
                  Attached Document:
                </span>
                <div className="max-h-80 overflow-auto border border-[#f0ebe3] rounded-lg p-2 flex justify-center">
                  <img
                    src={selectedInvoice.attachment_url}
                    alt="Invoice Document Preview"
                    className="max-h-72 object-contain"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsViewModalOpen(false);
                  setSelectedInvoice(null);
                }}
                className="px-5 py-2 bg-[var(--trivena-burgundy)] text-white font-bold rounded-xl text-xs hover:bg-[var(--trivena-burgundy-dark)] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL 4: Excel Import Preview Modal */}
      <Modal
        isOpen={!!pendingExcelRows}
        onClose={() => {
          setPendingExcelRows(null);
          setPendingExcelMeta(null);
        }}
        title={`Review Excel Import (${pendingExcelRows?.length || 0} Records)`}
      >
        <div className="space-y-4">
          <p className="text-xs text-[#776b5d]">
            The following invoice rows were parsed from sheet <b>"{pendingExcelMeta?.sheetName}"</b> in <b>"{pendingExcelMeta?.fileName}"</b>. Click "Confirm Import" to append them to your Invoice Register.
          </p>

          <div className="max-h-72 overflow-auto border border-[#e5ddd1] rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#fcfaf6] border-b border-[#e9e1d5] text-[#776b5d] font-bold sticky top-0">
                  <th className="py-2 px-3">#</th>
                  <th className="py-2 px-3">Vendor</th>
                  <th className="py-2 px-3">Description</th>
                  <th className="py-2 px-3">Qty</th>
                  <th className="py-2 px-3">Cost/Unit</th>
                  <th className="py-2 px-3">Total</th>
                  <th className="py-2 px-3">Paid By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ebe3]">
                {pendingExcelRows?.map((row, i) => (
                  <tr key={i} className="hover:bg-[#faf6ee]/50">
                    <td className="py-2 px-3 text-[#776b5d]">{i + 1}</td>
                    <td className="py-2 px-3 font-bold text-[var(--trivena-burgundy)]">{row.vendor}</td>
                    <td className="py-2 px-3 max-w-[180px] truncate">{row.description}</td>
                    <td className="py-2 px-3">{row.buying_quantity}</td>
                    <td className="py-2 px-3">{formatMoney(row.per_qty_cost)}</td>
                    <td className="py-2 px-3 font-bold text-[var(--trivena-burgundy)]">{formatMoney(row.total_amount)}</td>
                    <td className="py-2 px-3 text-[#776b5d]">{row.paid_by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#f0ebe3]">
            <button
              type="button"
              onClick={() => {
                setPendingExcelRows(null);
                setPendingExcelMeta(null);
              }}
              className="px-4 py-2 bg-white border border-[#e5ddd1] text-[#776b5d] font-bold rounded-xl text-xs hover:bg-[#faf6ee] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmExcelImport}
              className="px-5 py-2 bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
            >
              Confirm Import ({pendingExcelRows?.length} Records)
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL 5: OCR Review Modal */}
      <Modal
        isOpen={!!ocrReviewData}
        onClose={() => {
          setOcrReviewData(null);
          setOcrPreviewUrl(null);
        }}
        title="Review Scanned Invoice Details"
      >
        {ocrReviewData && (
          <div className="space-y-4">
            <p className="text-xs text-[#776b5d]">
              Review and adjust the extracted invoice details before saving to your register.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Document Preview */}
              {ocrPreviewUrl && (
                <div className="border border-[#e5ddd1] rounded-xl p-2 bg-[#fdfbf7] flex flex-col items-center justify-center">
                  <span className="text-[11px] font-bold text-[#776b5d] block mb-2">
                    Scanned Document
                  </span>
                  <div className="max-h-64 overflow-auto border border-[#f0ebe3] rounded-lg">
                    <img
                      src={ocrPreviewUrl}
                      alt="Scanned invoice"
                      className="max-h-60 object-contain"
                    />
                  </div>
                </div>
              )}

              {/* Editable Fields */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#776b5d] mb-1">
                    Vendor Name *
                  </label>
                  <input
                    type="text"
                    value={ocrReviewData.vendor}
                    onChange={(e) =>
                      setOcrReviewData({ ...ocrReviewData, vendor: e.target.value })
                    }
                    className="w-full bg-white border border-[#e5ddd1] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#30271f]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#776b5d] mb-1">
                    Invoice Number
                  </label>
                  <input
                    type="text"
                    value={ocrReviewData.invoice_number}
                    onChange={(e) =>
                      setOcrReviewData({ ...ocrReviewData, invoice_number: e.target.value })
                    }
                    className="w-full bg-white border border-[#e5ddd1] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#30271f]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-[#776b5d] mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      value={ocrReviewData.buying_quantity}
                      onChange={(e) =>
                        setOcrReviewData({ ...ocrReviewData, buying_quantity: e.target.value })
                      }
                      className="w-full bg-white border border-[#e5ddd1] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#30271f]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#776b5d] mb-1">
                      Total Cost (₹) *
                    </label>
                    <input
                      type="number"
                      value={ocrReviewData.total_amount}
                      onChange={(e) =>
                        setOcrReviewData({ ...ocrReviewData, total_amount: e.target.value })
                      }
                      className="w-full bg-white border border-[#e5ddd1] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#30271f]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#776b5d] mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={ocrReviewData.description}
                    onChange={(e) =>
                      setOcrReviewData({ ...ocrReviewData, description: e.target.value })
                    }
                    className="w-full bg-white border border-[#e5ddd1] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#30271f]"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#f0ebe3]">
              <button
                type="button"
                onClick={() => {
                  setOcrReviewData(null);
                  setOcrPreviewUrl(null);
                }}
                className="px-4 py-2 bg-white border border-[#e5ddd1] text-[#776b5d] font-bold rounded-xl text-xs hover:bg-[#faf6ee] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveOcrInvoice}
                className="px-5 py-2 bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
              >
                Save to Invoices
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
            await deleteInvoice(deleteTargetId);
            setDeleteTargetId(null);
          }
        }}
        title="Delete Invoice Record"
        message="Are you sure you want to delete this invoice record? This action cannot be undone."
        confirmLabel="Delete Record"
        isDestructive={true}
      />
    </div>
  );
};
