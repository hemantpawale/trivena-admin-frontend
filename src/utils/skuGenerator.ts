import {
  PREDEFINED_CODE_BY_NORMALIZED_NAME,
  PREDEFINED_NAME_BY_CODE,
  normalizeProductType,
  resolveCanonicalProductType,
} from '../constants/skuProductTypes';

export const BRAND_CODE = 'TRI';
export const PRODUCT_CODE = 'S';
export const SKU_REGEX = /^TRIS([A-Z]{2})([1-9]\d*)$/;

export interface InventoryRowInput {
  rowIndex: number; // 0-based row index in worksheet
  product: string;
  productType: string;
  sku: string;
}

export interface SkuMasterEntry {
  productType: string;
  typeCode: string;
  lastSerial: number;
}

export interface OtherSheetSkuRecord {
  sheetName: string;
  rowIndex: number;
  productType?: string;
  sku: string;
}

export interface GeneratedSkuResult {
  updatedRows: Array<{ rowIndex: number; sku: string }>;
  generatedCount: number;
  skuMasterEntries: SkuMasterEntry[];
  warnings: string[];
}

export function parseSku(sku: string): { typeCode: string; serial: number } | null {
  const trimmed = sku.trim().toUpperCase();
  const match = SKU_REGEX.exec(trimmed);
  if (!match) return null;
  return {
    typeCode: match[1],
    serial: parseInt(match[2], 10),
  };
}

/**
 * Generates a unique 2-letter uppercase alphabetic code for a new product type.
 */
export function generateUniqueTypeCode(productType: string, usedCodes: Set<string>): string {
  const lettersOnly = productType
    .toUpperCase()
    .replace(/[^A-Z\s]/g, ' ')
    .trim();
  const words = lettersOnly.split(/\s+/).filter(Boolean);

  const candidates: string[] = [];

  if (words.length >= 2) {
    candidates.push(words[0][0] + words[1][0]);
  }
  const joined = words.join('');
  if (joined.length >= 2) {
    candidates.push(joined.slice(0, 2));
    for (let i = 1; i < joined.length; i++) {
      candidates.push(joined[0] + joined[i]);
    }
  }

  for (const candidate of candidates) {
    if (/^[A-Z]{2}$/.test(candidate) && !usedCodes.has(candidate)) {
      return candidate;
    }
  }

  // Fallback: scan AA..ZZ
  for (let i = 65; i <= 90; i++) {
    for (let j = 65; j <= 90; j++) {
      const code = String.fromCharCode(i) + String.fromCharCode(j);
      if (!usedCodes.has(code)) {
        return code;
      }
    }
  }

  throw new Error('Exhausted all possible two-letter product type codes.');
}

export function processInventorySkus(params: {
  selectedSheetRows: InventoryRowInput[];
  otherSheetRecords: OtherSheetSkuRecord[];
  existingSkuMaster: SkuMasterEntry[];
  hasSkuMasterSheet: boolean;
}): GeneratedSkuResult {
  const { selectedSheetRows, otherSheetRecords, existingSkuMaster, hasSkuMasterSheet } = params;

  const warnings: string[] = [];
  const codeByNormalizedType = new Map<string, string>(PREDEFINED_CODE_BY_NORMALIZED_NAME);
  const canonicalNameByCode = new Map<string, string>(PREDEFINED_NAME_BY_CODE);
  const usedCodes = new Set<string>(PREDEFINED_CODE_BY_NORMALIZED_NAME.values());
  const maxSerialByCode = new Map<string, number>();

  const registerTypeMapping = (rawType: string, code: string, sourceLabel: string) => {
    const canonical = resolveCanonicalProductType(rawType);
    const norm = normalizeProductType(canonical);

    const existingCode = codeByNormalizedType.get(norm);
    if (existingCode && existingCode !== code) {
      throw new Error(
        `Conflicting product type mapping in ${sourceLabel}: "${canonical}" is mapped to both "${existingCode}" and "${code}".`
      );
    }

    const existingNameForCode = canonicalNameByCode.get(code);
    if (existingNameForCode && normalizeProductType(existingNameForCode) !== norm) {
      throw new Error(
        `Conflicting type code in ${sourceLabel}: code "${code}" is assigned to both "${existingNameForCode}" and "${canonical}".`
      );
    }

    codeByNormalizedType.set(norm, code);
    canonicalNameByCode.set(code, canonical);
    usedCodes.add(code);
  };

  // 1. Load SKU Master sheet if available
  for (const entry of existingSkuMaster) {
    const code = entry.typeCode.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) {
      throw new Error(`Invalid Type Code "${entry.typeCode}" in SKU Master for "${entry.productType}".`);
    }
    registerTypeMapping(entry.productType, code, 'SKU Master');
    const prev = maxSerialByCode.get(code) ?? 0;
    if (entry.lastSerial > prev) {
      maxSerialByCode.set(code, entry.lastSerial);
    }
  }

  // 2. Scan all existing SKUs across other worksheets and selected worksheet for duplicates, validity, and max serials
  const seenSkus = new Map<string, string>(); // SKU -> location

  const recordExistingSku = (skuRaw: string, productTypeRaw: string | undefined, location: string) => {
    const sku = skuRaw.trim().toUpperCase();
    const parsed = parseSku(sku);
    if (!parsed) {
      throw new Error(
        `Invalid existing SKU "${skuRaw}" at ${location}. Expected format: TRIS + 2-letter code + positive integer (e.g. TRISML11).`
      );
    }

    if (seenSkus.has(sku)) {
      throw new Error(
        `Duplicate SKU "${sku}" detected at ${location} (already exists at ${seenSkus.get(sku)}).`
      );
    }
    seenSkus.set(sku, location);

    if (productTypeRaw && productTypeRaw.trim()) {
      registerTypeMapping(productTypeRaw, parsed.typeCode, location);
    }

    const prev = maxSerialByCode.get(parsed.typeCode) ?? 0;
    if (parsed.serial > prev) {
      maxSerialByCode.set(parsed.typeCode, parsed.serial);
    }
  };

  for (const rec of otherSheetRecords) {
    if (rec.sku.trim()) {
      recordExistingSku(rec.sku, rec.productType, `${rec.sheetName} row ${rec.rowIndex + 1}`);
    }
  }

  for (const row of selectedSheetRows) {
    if (row.sku.trim()) {
      recordExistingSku(row.sku, row.productType, `selected sheet row ${row.rowIndex + 1}`);
    }
  }

  if (!hasSkuMasterSheet && seenSkus.size === 0) {
    warnings.push(
      'No SKU Master sheet or existing SKUs found in this workbook. SKU uniqueness outside this workbook cannot be guaranteed.'
    );
  } else if (!hasSkuMasterSheet) {
    warnings.push(
      'No SKU Master sheet found. Continuing from highest SKUs present in the workbook; SKU uniqueness outside this workbook cannot be guaranteed.'
    );
  }

  // 3. Generate SKUs for blank SKU cells on non-empty inventory rows
  const updatedRows: Array<{ rowIndex: number; sku: string }> = [];

  for (const row of selectedSheetRows) {
    const hasProduct = row.product.trim().length > 0;
    const hasType = row.productType.trim().length > 0;

    // Ignore empty inventory rows
    if (!hasProduct && !hasType) {
      continue;
    }

    // Preserve all existing valid SKU codes
    if (row.sku.trim().length > 0) {
      continue;
    }

    if (!hasType) {
      throw new Error(
        `Row ${row.rowIndex + 1} ("${row.product}") is missing a Product Type.`
      );
    }

    const canonicalType = resolveCanonicalProductType(row.productType);
    const normType = normalizeProductType(canonicalType);

    let typeCode = codeByNormalizedType.get(normType);
    if (!typeCode) {
      typeCode = generateUniqueTypeCode(canonicalType, usedCodes);
      codeByNormalizedType.set(normType, typeCode);
      canonicalNameByCode.set(typeCode, canonicalType);
      usedCodes.add(typeCode);
    }

    let nextSerial = (maxSerialByCode.get(typeCode) ?? 0) + 1;
    let newSku = `${BRAND_CODE}${PRODUCT_CODE}${typeCode}${nextSerial}`;
    while (seenSkus.has(newSku)) {
      nextSerial += 1;
      newSku = `${BRAND_CODE}${PRODUCT_CODE}${typeCode}${nextSerial}`;
    }

    maxSerialByCode.set(typeCode, nextSerial);
    seenSkus.set(newSku, `selected sheet row ${row.rowIndex + 1}`);
    updatedRows.push({ rowIndex: row.rowIndex, sku: newSku });
  }

  // 4. Build updated SKU Master entries
  const skuMasterEntries: SkuMasterEntry[] = [];
  for (const [code, lastSerial] of maxSerialByCode.entries()) {
    const productType = canonicalNameByCode.get(code) ?? code;
    skuMasterEntries.push({ productType, typeCode: code, lastSerial });
  }
  skuMasterEntries.sort((a, b) => a.productType.localeCompare(b.productType));

  return {
    updatedRows,
    generatedCount: updatedRows.length,
    skuMasterEntries,
    warnings,
  };
}
