import * as XLSX from 'xlsx';
import { Product, SellingRecord, ExpenseRecord, Invoice } from '../types';
import { formatMoney, formatDate } from './formatters';

interface HeaderAliasMap {
  [key: string]: string[];
}

const ALIASES: HeaderAliasMap = {
  sku: ['sku', 'skucode', 'itemsku'],
  code: ['code', 'productcode', 'sareecode', 'itemcode'],
  purchase: ['purchase', 'purchaseprice', 'buyingprice', 'perqtycost', 'costprice', 'buyingcost', 'rate'],
  type: ['producttype', 'type', 'sareetype', 'category'],
  pattern: ['pattern', 'design', 'fabric'],
  color: ['color', 'colour'],
  buyer: ['buyer', 'vendor', 'supplier'],
  city: ['city', 'location'],
  product: ['product', 'productname', 'item'],
};

const normalize = (val: unknown) =>
  String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s._\-()]+/g, '');

const findCol = (headers: unknown[], key: string): number => {
  const names = ALIASES[key] || [key];
  const exact = headers.findIndex((h) => names.includes(normalize(h)));
  if (exact >= 0) return exact;
  return headers.findIndex((h) => names.some((n) => normalize(h).includes(n)));
};

export interface ParsedPurchaseRow {
  sku: string;
  code: string;
  product: string;
  type: string;
  color: string;
  pattern: string;
  vendor: string;
  city: string;
  purchase: number;
}

export interface ExcelParseResult {
  sheetName: string;
  rows: ParsedPurchaseRow[];
  totalRows: number;
  duplicateRows: number;
}

export function parsePurchaseExcel(
  data: ArrayBuffer,
  existingCodes: Set<string>
): ExcelParseResult {
  const workbook = XLSX.read(data, { type: 'array', cellDates: true });
  const candidates = [];

  for (const sheetName of workbook.SheetNames) {
    const ws = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: '',
      blankrows: false,
    });

    for (let ri = 0; ri < Math.min(rows.length, 80); ri++) {
      const headers = rows[ri] || [];
      const codeCol = findCol(headers, 'code');
      const skuCol = findCol(headers, 'sku');
      const purchaseCol = findCol(headers, 'purchase');

      if (purchaseCol >= 0 && (codeCol >= 0 || skuCol >= 0)) {
        candidates.push({
          sheetName,
          rows,
          headerIndex: ri,
          headers,
          codeCol,
          skuCol,
          purchaseCol,
          typeCol: findCol(headers, 'type'),
          patternCol: findCol(headers, 'pattern'),
          colorCol: findCol(headers, 'color'),
          buyerCol: findCol(headers, 'buyer'),
          cityCol: findCol(headers, 'city'),
          productCol: headers.findIndex((h) =>
            ['product', 'productname', 'item'].includes(normalize(h))
          ),
          score:
            (codeCol >= 0 ? 4 : 0) +
            (skuCol >= 0 ? 2 : 0) +
            (purchaseCol >= 0 ? 4 : 0) +
            (findCol(headers, 'buyer') >= 0 ? 2 : 0),
        });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  if (!candidates.length) {
    throw new Error(
      'Could not identify a header row. Required columns: Code (or SKU) and Purchase Price.'
    );
  }

  const c = candidates[0];
  const value = (row: unknown[], col: number): unknown => (col >= 0 ? row[col] : '');

  const imported: ParsedPurchaseRow[] = c.rows
    .slice(c.headerIndex + 1)
    .map((row) => {
      const code = String(value(row, c.codeCol) || '').trim();
      const sku = String(value(row, c.skuCol) || '').trim();
      const rawPurchase = value(row, c.purchaseCol);
      const purchase =
        typeof rawPurchase === 'number'
          ? rawPurchase
          : Number(String(rawPurchase ?? '').replace(/[₹,\s]/g, ''));

      return {
        sku,
        code,
        product: String(value(row, c.productCol) || 'Saree').trim(),
        type: String(value(row, c.typeCol) || '').trim(),
        color: String(value(row, c.colorCol) || '').trim(),
        pattern: String(value(row, c.patternCol) || '').trim(),
        vendor: String(value(row, c.buyerCol) || '').trim(),
        city: String(value(row, c.cityCol) || '').trim(),
        purchase: Number.isFinite(purchase) ? purchase : 0,
      };
    })
    .filter((x) => (x.code || x.sku) && Number.isFinite(x.purchase) && x.purchase >= 0);

  if (!imported.length) {
    throw new Error(
      `Found possible headers on sheet "${c.sheetName}", but no product rows with valid Code/SKU and Purchase Price.`
    );
  }

  // Filter out duplicate codes already present in the inventory
  const unique = imported.filter((p) => {
    const codeKey = p.code.toLowerCase();
    return !existingCodes.has(codeKey);
  });

  return {
    sheetName: c.sheetName,
    rows: unique,
    totalRows: imported.length,
    duplicateRows: imported.length - unique.length,
  };
}

/**
 * Generates and downloads the standard TRIVENA Purchase Details Excel Template
 */
export function downloadPurchaseTemplate(): void {
  const aoa = [
    [],
    ['', 'TRIVENA Product Purchase Details Template'],
    [],
    [],
    [
      '',
      'Sr No.',
      'SKU',
      'Code',
      'Product Type',
      'Pattern',
      'Color',
      'Buyer / Vendor',
      'City',
      'Purchase Price',
    ],
    ['', 1, 'TRSATIPE01', 'TRIS01', 'Morani Sequence', 'Tissue', 'Peach', 'Bharat Synthetics', 'Pune', 745],
    ['', 2, 'TRSATIPI02', 'TRIS02', 'Morani Sequence', 'Tissue', 'Pista', 'Bharat Synthetics', 'Pune', 745],
  ];

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [
    { wch: 3 },
    { wch: 9 },
    { wch: 18 },
    { wch: 14 },
    { wch: 24 },
    { wch: 18 },
    { wch: 16 },
    { wch: 24 },
    { wch: 14 },
    { wch: 16 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Purchase Details');
  XLSX.writeFile(wb, 'Trivena_Purchase_Details_Template.xlsx');
}

/**
 * Exports products table to Excel
 */
export function exportProductsToExcel(products: Product[]): void {
  const data = products.map((p, i) => ({
    'Sr No': i + 1,
    'SKU': p.sku,
    'Product Code': p.code,
    'Product': p.product,
    'Product Type': p.product_type,
    'Pattern': p.pattern,
    'Color': p.color,
    'Vendor': p.vendor,
    'City': p.city,
    'Purchase Price (₹)': p.purchase_price,
    'Expenses (₹)': p.expense_snapshot,
    'Landing Cost (₹)': p.purchase_price + p.expense_snapshot,
    'Date Added': formatDate(p.created_at),
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Purchases');
  XLSX.writeFile(wb, `Trivena_Purchases_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Exports sales records to Excel
 */
export function exportSalesToExcel(sales: SellingRecord[]): void {
  const data = sales.map((s, i) => ({
    'Sr No': i + 1,
    'Code': s.code,
    'Product Type': s.product_type,
    'Pattern': s.pattern,
    'Color': s.color,
    'Vendor': s.vendor,
    'Purchase (₹)': s.purchase_price,
    'Purchase Expenses (₹)': s.purchase_expenses,
    'Landing Cost (₹)': s.landing_cost,
    'Margin (%)': s.margin_percent,
    'Extra Expenses (₹)': s.extra_expenses,
    'Tag Price (₹)': s.tag_price,
    'Selling Price (₹)': s.selling_price,
    'Discount (₹)': s.discount_amount,
    'Discount (%)': s.discount_percent.toFixed(1),
    'Profit (₹)': s.profit,
    'Sale Date': formatDate(s.sale_date),
    'Customer': s.customer_name || '—',
    'Phone': s.customer_phone || '—',
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sales');
  XLSX.writeFile(wb, `Trivena_Sales_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Exports expense records to Excel
 */
export function exportExpensesToExcel(expenses: ExpenseRecord[]): void {
  const data = expenses.map((e, i) => ({
    'Sr No': i + 1,
    'Date': formatDate(e.expense_date),
    'Vendor': e.vendor,
    'Description': e.description,
    'Quantity': e.quantity,
    'Per Qty Cost (₹)': e.per_qty_cost,
    'Discount (%)': e.discount_percent,
    'GST (%)': e.gst_percent,
    'Total Expense (₹)': e.total_expense,
    'Paid By': e.paid_by || '—',
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Expenses');
  XLSX.writeFile(wb, `Trivena_Expenses_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Download standard Invoice Excel Template
 */
export function downloadInvoiceTemplate(): void {
  const aoa = [
    [
      'Vendor',
      'Product Description',
      'HSN No',
      'Product / Product Type',
      'Buying Quantity',
      'Per Qty Cost',
      'Discount %',
      'GST %',
      'Delivery Charges',
      'Total Buying Cost',
      'Paid By Account',
      'Invoice No',
      'Invoice Date',
    ],
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [
    { wch: 24 },
    { wch: 30 },
    { wch: 14 },
    { wch: 24 },
    { wch: 16 },
    { wch: 16 },
    { wch: 13 },
    { wch: 10 },
    { wch: 18 },
    { wch: 20 },
    { wch: 22 },
    { wch: 16 },
    { wch: 16 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Saree Invoice');
  XLSX.writeFile(wb, 'Trivena_Saree_Invoice_Template.xlsx');
}

/**
 * Exports invoices to Excel matching 13 standard columns
 */
export function exportInvoicesToExcel(invoices: Invoice[]): void {
  const data = invoices.map((r, i) => ({
    'Sr No': i + 1,
    'Vendor': r.vendor,
    'Product Description': r.description || '—',
    'HSN No': r.hsn_number || '—',
    'Product Type': r.product_type || '—',
    'Buying Quantity': r.buying_quantity,
    'Per Qty Cost': r.per_qty_cost,
    'Discount %': r.discount_percent,
    'GST %': r.gst_percent,
    'Delivery Charges': r.delivery_charges,
    'Total Buying Cost': r.total_amount,
    'Paid By Account': r.paid_by || '—',
    'Invoice No': r.invoice_number || '—',
    'Invoice Date': r.invoice_date,
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Saree Invoice');
  XLSX.writeFile(wb, `Trivena_Invoice_Register_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Exports invoices to CSV matching standard columns
 */
export function exportInvoicesToCSV(invoices: Invoice[]): void {
  const headers = [
    'Vendor',
    'Product Description',
    'HSN No',
    'Product / Product Type',
    'Buying Quantity',
    'Per Qty Cost',
    'Discount %',
    'GST %',
    'Delivery Charges',
    'Total Buying Cost',
    'Paid By Account',
    'Invoice No',
    'Invoice Date',
  ];
  const rows = invoices.map((r) => [
    r.vendor,
    r.description || '',
    r.hsn_number || '',
    r.product_type || '',
    r.buying_quantity,
    r.per_qty_cost,
    r.discount_percent,
    r.gst_percent,
    r.delivery_charges,
    r.total_amount,
    r.paid_by || '',
    r.invoice_number || '',
    r.invoice_date,
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = `Trivena_Invoice_Register_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export interface ParsedInvoiceRow {
  vendor: string;
  description: string;
  hsn_number: string;
  product_type: string;
  buying_quantity: number;
  per_qty_cost: number;
  discount_percent: number;
  gst_percent: number;
  delivery_charges: number;
  total_amount: number;
  paid_by: string;
  invoice_number: string;
  invoice_date: string;
}

export interface InvoiceExcelParseResult {
  sheetName: string;
  fileName: string;
  rows: ParsedInvoiceRow[];
}

export function parseInvoiceExcel(data: ArrayBuffer, fileName: string): InvoiceExcelParseResult {
  const workbook = XLSX.read(data, { type: 'array', cellDates: true });
  const candidates = [];

  const invoiceAliases: Record<string, string[]> = {
    vendor: ['vendor', 'supplier', 'party', 'buyer'],
    description: ['productdescription', 'description', 'particulars', 'item', 'itemdescription'],
    hsn: ['hsn', 'hsnno', 'hsnnumber', 'hsncode'],
    productType: ['producttype', 'productproducttype', 'type', 'category', 'sareetype'],
    buyingQuantity: ['buyingquantity', 'qty', 'quantity', 'pcs', 'count'],
    perQtyCost: ['perqtycost', 'cost', 'rate', 'price', 'unitprice', 'buyingprice'],
    discountPct: ['discount', 'discountpct', 'discount%', 'disc%'],
    gstPct: ['gst', 'gstpct', 'gst%', 'tax', 'tax%'],
    deliveryCharges: ['deliverycharges', 'delivery', 'shipping', 'freight'],
    totalBuyingCost: ['totalbuyingcost', 'total', 'amount', 'totalamount', 'netamount', 'totalcost'],
    paidByAccount: ['paidbyaccount', 'paidby', 'account', 'paymentmode', 'paidfrom'],
    invoiceNo: ['invoiceno', 'invoicenumber', 'billno', 'billnumber', 'no'],
    invoiceDate: ['invoicedate', 'date', 'billdate', 'dated'],
  };

  const getCol = (headers: unknown[], key: string): number => {
    const aliases = invoiceAliases[key] || [key.toLowerCase()];
    return headers.findIndex((h) => {
      const clean = normalize(h);
      return aliases.some((a) => clean === a || clean.includes(a));
    });
  };

  for (const sheetName of workbook.SheetNames) {
    const ws = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '', blankrows: false });
    for (let ri = 0; ri < Math.min(rows.length, 60); ri++) {
      const headers = rows[ri] || [];
      const vendorCol = getCol(headers, 'vendor');
      const descCol = getCol(headers, 'description');
      const qtyCol = getCol(headers, 'buyingQuantity');
      const costCol = getCol(headers, 'perQtyCost');
      const totalCol = getCol(headers, 'totalBuyingCost');

      let score = 0;
      if (vendorCol >= 0) score += 3;
      if (descCol >= 0) score += 2;
      if (qtyCol >= 0) score += 2;
      if (costCol >= 0) score += 2;
      if (totalCol >= 0) score += 3;

      if (score >= 4) {
        candidates.push({
          sheetName,
          rows,
          headerIndex: ri,
          score: (sheetName.toLowerCase().includes('invoice') ? 10 : 0) + score,
          cols: {
            vendor: vendorCol,
            description: descCol,
            hsn: getCol(headers, 'hsn'),
            productType: getCol(headers, 'productType'),
            buyingQuantity: qtyCol,
            perQtyCost: costCol,
            discountPct: getCol(headers, 'discountPct'),
            gstPct: getCol(headers, 'gstPct'),
            deliveryCharges: getCol(headers, 'deliveryCharges'),
            totalBuyingCost: totalCol,
            paidByAccount: getCol(headers, 'paidByAccount'),
            invoiceNo: getCol(headers, 'invoiceNo'),
            invoiceDate: getCol(headers, 'invoiceDate'),
          },
        });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  if (!candidates.length) {
    throw new Error('Could not find invoice columns. Workbook should contain Vendor, Product Description, Quantity, and Cost/Total columns.');
  }

  const chosen = candidates[0];
  const parsedRows: ParsedInvoiceRow[] = [];

  for (let ri = chosen.headerIndex + 1; ri < chosen.rows.length; ri++) {
    const row = chosen.rows[ri] || [];
    const getVal = (idx: number) => (idx >= 0 ? String(row[idx] ?? '').trim() : '');
    const getNum = (idx: number) => {
      if (idx < 0) return 0;
      const v = String(row[idx] ?? '').replace(/[^0-9.-]+/g, '');
      const parsed = parseFloat(v);
      return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
    };

    const vendor = getVal(chosen.cols.vendor);
    const description = getVal(chosen.cols.description);
    const qty = getNum(chosen.cols.buyingQuantity) || 1;
    const perCost = getNum(chosen.cols.perQtyCost);
    const discount = getNum(chosen.cols.discountPct);
    const gst = getNum(chosen.cols.gstPct);
    const delivery = getNum(chosen.cols.deliveryCharges);
    let total = getNum(chosen.cols.totalBuyingCost);

    if (!vendor && !description && !total && !perCost) continue;

    if (!total && perCost) {
      const sub = qty * perCost;
      const discVal = (sub * discount) / 100;
      const tax = ((sub - discVal) * gst) / 100;
      total = sub - discVal + tax + delivery;
    }

    let invDate = getVal(chosen.cols.invoiceDate);
    if (!invDate || isNaN(Date.parse(invDate))) {
      invDate = new Date().toISOString().slice(0, 10);
    } else {
      invDate = new Date(invDate).toISOString().slice(0, 10);
    }

    parsedRows.push({
      vendor: vendor || 'Direct Purchase',
      description: description || 'Saree Invoice Line Item',
      hsn_number: getVal(chosen.cols.hsn) || '5208',
      product_type: getVal(chosen.cols.productType) || 'Saree',
      buying_quantity: qty,
      per_qty_cost: perCost,
      discount_percent: discount,
      gst_percent: gst,
      delivery_charges: delivery,
      total_amount: total,
      paid_by: getVal(chosen.cols.paidByAccount) || 'Bank Transfer',
      invoice_number: getVal(chosen.cols.invoiceNo) || '',
      invoice_date: invDate,
    });
  }

  return {
    sheetName: chosen.sheetName,
    fileName,
    rows: parsedRows,
  };
}
