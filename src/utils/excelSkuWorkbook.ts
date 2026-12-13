import * as XLSX from 'xlsx';
import type {
  InventoryRowInput,
  OtherSheetSkuRecord,
  SkuMasterEntry,
} from './skuGenerator';

export const SKU_MASTER_SHEET_NAME = 'SKU Master';

export interface DetectedColumns {
  headerRowIndex: number;
  productCol: number;
  productTypeCol: number;
  skuCol: number;
}

export async function readWorkbookFromFile(file: File): Promise<XLSX.WorkBook> {
  if (!file.name.toLowerCase().endsWith('.xlsx')) {
    throw new Error('Invalid file format. Please upload an Excel (.xlsx) file.');
  }

  const buffer = await file.arrayBuffer();
  try {
    const workbook = XLSX.read(buffer, { type: 'array', cellStyles: true, cellFormula: true });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('The uploaded Excel workbook contains no worksheets.');
    }
    return workbook;
  } catch (err) {
    if (err instanceof Error && err.message.includes('no worksheets')) {
      throw err;
    }
    throw new Error('Unable to read Excel file. Please ensure it is a valid .xlsx workbook.');
  }
}

export function findDefaultInventorySheet(sheetNames: string[]): string {
  const exactInventory = sheetNames.find((name) => name.trim().toLowerCase() === 'inventory');
  if (exactInventory) return exactInventory;

  const nonMaster = sheetNames.find(
    (name) => name.trim().toLowerCase() !== SKU_MASTER_SHEET_NAME.toLowerCase()
  );
  return nonMaster ?? sheetNames[0] ?? '';
}

function getCellString(sheet: XLSX.WorkSheet, row: number, col: number): string {
  const addr = XLSX.utils.encode_cell({ r: row, c: col });
  const cell = sheet[addr];
  if (!cell || cell.v === undefined || cell.v === null) return '';
  return String(cell.v).trim();
}

export function detectColumns(sheet: XLSX.WorkSheet): DetectedColumns {
  const ref = sheet['!ref'];
  if (!ref) {
    throw new Error('The selected worksheet is empty.');
  }

  const range = XLSX.utils.decode_range(ref);
  const maxHeaderScanRow = Math.min(range.e.r, 10);

  for (let r = range.s.r; r <= maxHeaderScanRow; r++) {
    let productCol = -1;
    let productTypeCol = -1;
    let skuCol = -1;

    for (let c = range.s.c; c <= range.e.c; c++) {
      const header = getCellString(sheet, r, c).toLowerCase().replace(/\s+/g, ' ');
      if (header === 'product') productCol = c;
      else if (header === 'product type') productTypeCol = c;
      else if (header === 'sku') skuCol = c;
    }

    if (productCol !== -1 && productTypeCol !== -1 && skuCol !== -1) {
      return { headerRowIndex: r, productCol, productTypeCol, skuCol };
    }
  }

  throw new Error(
    'Missing required columns. The worksheet must contain "Product", "Product Type", and "SKU" headers.'
  );
}

export function extractSelectedSheetRows(
  sheet: XLSX.WorkSheet,
  cols: DetectedColumns
): InventoryRowInput[] {
  const ref = sheet['!ref'];
  if (!ref) return [];
  const range = XLSX.utils.decode_range(ref);
  const rows: InventoryRowInput[] = [];

  for (let r = cols.headerRowIndex + 1; r <= range.e.r; r++) {
    rows.push({
      rowIndex: r,
      product: getCellString(sheet, r, cols.productCol),
      productType: getCellString(sheet, r, cols.productTypeCol),
      sku: getCellString(sheet, r, cols.skuCol),
    });
  }

  return rows;
}

export function extractOtherSheetSkuRecords(
  workbook: XLSX.WorkBook,
  selectedSheetName: string
): OtherSheetSkuRecord[] {
  const records: OtherSheetSkuRecord[] = [];

  for (const sheetName of workbook.SheetNames) {
    if (
      sheetName === selectedSheetName ||
      sheetName.trim().toLowerCase() === SKU_MASTER_SHEET_NAME.toLowerCase()
    ) {
      continue;
    }

    const sheet = workbook.Sheets[sheetName];
    if (!sheet || !sheet['!ref']) continue;

    try {
      const cols = detectColumns(sheet);
      const range = XLSX.utils.decode_range(sheet['!ref']);
      for (let r = cols.headerRowIndex + 1; r <= range.e.r; r++) {
        const sku = getCellString(sheet, r, cols.skuCol);
        if (sku) {
          records.push({
            sheetName,
            rowIndex: r,
            productType: getCellString(sheet, r, cols.productTypeCol),
            sku,
          });
        }
      }
    } catch {
      // Non-inventory auxiliary sheets without Product/Product Type/SKU columns are skipped
    }
  }

  return records;
}

export function readSkuMasterSheet(workbook: XLSX.WorkBook): {
  hasSkuMasterSheet: boolean;
  entries: SkuMasterEntry[];
} {
  const masterName = workbook.SheetNames.find(
    (n) => n.trim().toLowerCase() === SKU_MASTER_SHEET_NAME.toLowerCase()
  );
  if (!masterName) {
    return { hasSkuMasterSheet: false, entries: [] };
  }

  const sheet = workbook.Sheets[masterName];
  if (!sheet || !sheet['!ref']) {
    return { hasSkuMasterSheet: true, entries: [] };
  }

  const range = XLSX.utils.decode_range(sheet['!ref']);
  let typeCol = -1;
  let codeCol = -1;
  let serialCol = -1;
  let headerRow = -1;

  for (let r = range.s.r; r <= Math.min(range.e.r, 5); r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const h = getCellString(sheet, r, c).toLowerCase().replace(/\s+/g, ' ');
      if (h === 'product type') typeCol = c;
      else if (h === 'type code') codeCol = c;
      else if (h === 'last serial') serialCol = c;
    }
    if (typeCol !== -1 && codeCol !== -1 && serialCol !== -1) {
      headerRow = r;
      break;
    }
  }

  if (headerRow === -1) {
    return { hasSkuMasterSheet: true, entries: [] };
  }

  const entries: SkuMasterEntry[] = [];
  for (let r = headerRow + 1; r <= range.e.r; r++) {
    const productType = getCellString(sheet, r, typeCol);
    const typeCode = getCellString(sheet, r, codeCol);
    const serialStr = getCellString(sheet, r, serialCol);
    const lastSerial = parseInt(serialStr, 10);

    if (productType && typeCode && !Number.isNaN(lastSerial)) {
      entries.push({ productType, typeCode, lastSerial });
    }
  }

  return { hasSkuMasterSheet: true, entries };
}

export function applyGeneratedSkusToWorkbook(params: {
  workbook: XLSX.WorkBook;
  selectedSheetName: string;
  skuCol: number;
  updatedRows: Array<{ rowIndex: number; sku: string }>;
  skuMasterEntries: SkuMasterEntry[];
}): void {
  const { workbook, selectedSheetName, skuCol, updatedRows, skuMasterEntries } = params;
  const sheet = workbook.Sheets[selectedSheetName];
  if (!sheet) {
    throw new Error(`Worksheet "${selectedSheetName}" not found.`);
  }

  for (const item of updatedRows) {
    const addr = XLSX.utils.encode_cell({ r: item.rowIndex, c: skuCol });
    const existingCell = sheet[addr] ?? {};
    sheet[addr] = {
      ...existingCell,
      t: 's',
      v: item.sku,
    };
  }

  // Create or update SKU Master worksheet
  const masterRows: Array<Array<string | number>> = [
    ['Product Type', 'Type Code', 'Last Serial'],
    ...skuMasterEntries.map((e) => [e.productType, e.typeCode, e.lastSerial]),
  ];
  const masterSheet = XLSX.utils.aoa_to_sheet(masterRows);
  masterSheet['!cols'] = [{ wch: 28 }, { wch: 14 }, { wch: 14 }];

  const existingMasterName = workbook.SheetNames.find(
    (n) => n.trim().toLowerCase() === SKU_MASTER_SHEET_NAME.toLowerCase()
  );

  if (existingMasterName) {
    workbook.Sheets[existingMasterName] = masterSheet;
  } else {
    XLSX.utils.book_append_sheet(workbook, masterSheet, SKU_MASTER_SHEET_NAME);
  }
}

export function exportWorkbook(workbook: XLSX.WorkBook, originalFilename: string): string {
  const baseName = originalFilename.replace(/\.xlsx$/i, '');
  const outputFilename = `${baseName}_SKU.xlsx`;
  XLSX.writeFile(workbook, outputFilename);
  return outputFilename;
}
