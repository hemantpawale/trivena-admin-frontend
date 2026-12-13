export interface ProductTypeMapping {
  canonicalName: string;
  code: string;
}

export const PREDEFINED_PRODUCT_TYPES: ProductTypeMapping[] = [
  { canonicalName: 'Morani Sequence', code: 'MS' },
  { canonicalName: 'Gunjan Silk', code: 'GS' },
  { canonicalName: 'Mul Cotton', code: 'ML' },
  { canonicalName: 'Mul Embroidery', code: 'ME' },
  { canonicalName: 'Ilkal', code: 'IL' },
  { canonicalName: 'Kalamkari', code: 'KL' },
  { canonicalName: 'KIYA (SB)', code: 'KY' },
  { canonicalName: 'Bentex Butta', code: 'BB' },
  { canonicalName: 'RUHI (KRISHNA)', code: 'RK' },
  { canonicalName: 'Vibhuti Paithani Bamboo', code: 'VP' },
  { canonicalName: 'Madhushree', code: 'MD' },
  { canonicalName: 'Maheshwari', code: 'MH' },
  { canonicalName: 'HMV -6352 (HMV)', code: 'HV' },
  { canonicalName: 'Sargam Linen', code: 'SL' },
  { canonicalName: 'Aarni Checks', code: 'AC' },
  { canonicalName: 'SMTW Unnati', code: 'SU' },
  { canonicalName: 'Zari Check', code: 'ZC' },
  { canonicalName: 'Zari Stripe', code: 'ZS' },
  { canonicalName: 'Multicolor Check', code: 'MC' },
  { canonicalName: 'Manvi Dolla R/P', code: 'MN' },
  { canonicalName: 'Tissue Mul', code: 'TM' },
  { canonicalName: 'AS Jamdani', code: 'AJ' },
  { canonicalName: 'Maheshwari Temple', code: 'MT' },
  { canonicalName: 'Chanderi Cotton', code: 'CC' },
  { canonicalName: 'Star Plus', code: 'SP' },
  { canonicalName: 'SMTW Aroma', code: 'SA' },
  { canonicalName: 'Kanchi Border', code: 'KB' },
  { canonicalName: 'Daisy', code: 'DY' },
  { canonicalName: 'Aastha Powerfull', code: 'AP' },
  { canonicalName: 'Jamdani Sequence', code: 'JS' },
  { canonicalName: 'Tissue Mirror', code: 'TR' },
  { canonicalName: 'Chanderi', code: 'CH' },
  { canonicalName: 'Banarshri', code: 'BN' },
];

/**
 * Product name aliases normalized to their canonical product type name.
 */
export const PRODUCT_TYPE_ALIASES: Record<string, string> = {
  'kiya': 'KIYA (SB)',
  'kiya sb': 'KIYA (SB)',
  'ruhi': 'RUHI (KRISHNA)',
  'ruhi krishna': 'RUHI (KRISHNA)',
  'hmv': 'HMV -6352 (HMV)',
  'hmv 6352': 'HMV -6352 (HMV)',
  'hmv -6352': 'HMV -6352 (HMV)',
  'aastha powerful': 'Aastha Powerfull',
  'banarasi': 'Banarshri',
  'banarashi': 'Banarshri',
  'manvi dolla': 'Manvi Dolla R/P',
  'aarni check': 'Aarni Checks',
  'zari checks': 'Zari Check',
  'zari stripes': 'Zari Stripe',
  'multicolor checks': 'Multicolor Check',
  'multi color check': 'Multicolor Check',
  'vibhuti paithani': 'Vibhuti Paithani Bamboo',
};

/**
 * Normalizes a product type string for case- and whitespace-insensitive comparison.
 */
export function normalizeProductType(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export const PREDEFINED_CODE_BY_NORMALIZED_NAME: Map<string, string> = new Map(
  PREDEFINED_PRODUCT_TYPES.map((item) => [normalizeProductType(item.canonicalName), item.code])
);

export const PREDEFINED_NAME_BY_NORMALIZED_NAME: Map<string, string> = new Map(
  PREDEFINED_PRODUCT_TYPES.map((item) => [normalizeProductType(item.canonicalName), item.canonicalName])
);

export const PREDEFINED_NAME_BY_CODE: Map<string, string> = new Map(
  PREDEFINED_PRODUCT_TYPES.map((item) => [item.code, item.canonicalName])
);

/**
 * Resolves a raw product type string to its canonical name if known (including aliases).
 */
export function resolveCanonicalProductType(rawName: string): string {
  const trimmed = rawName.trim().replace(/\s+/g, ' ');
  const normalized = trimmed.toLowerCase();

  if (PREDEFINED_NAME_BY_NORMALIZED_NAME.has(normalized)) {
    return PREDEFINED_NAME_BY_NORMALIZED_NAME.get(normalized)!;
  }

  const aliasTarget = PRODUCT_TYPE_ALIASES[normalized];
  if (aliasTarget) {
    return aliasTarget;
  }

  return trimmed;
}
