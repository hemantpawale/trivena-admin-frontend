export interface BrandingConfig {
  primary: string;
  accent: string;
  appearance: 'light' | 'dark' | string;
  logo: string;
}

export const DEFAULT_BRANDING: BrandingConfig = {
  primary: '#5a0e1c',
  accent: '#c8962e',
  appearance: 'light',
  logo: '/trivena-menu-logo.png',
};

const STORAGE_KEY = 'trivena_branding';

function parseHex(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Mixes a hex color toward black (amount < 0) or white (amount > 0).
 * amount in [-1, 1].
 */
export function adjustHex(hex: string, amount: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  const [r, g, b] = rgb;
  if (amount < 0) {
    const f = 1 + amount;
    return toHex(r * f, g * f, b * f);
  }
  return toHex(
    r + (255 - r) * amount,
    g + (255 - g) * amount,
    b + (255 - b) * amount,
  );
}

export function loadBranding(): BrandingConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_BRANDING,
        ...parsed,
      };
    }
  } catch {
    // ignore invalid JSON
  }
  return DEFAULT_BRANDING;
}

export function applyBrandingTheme(branding: Partial<BrandingConfig>): void {
  if (typeof document === 'undefined') return;
  const primary = branding.primary || DEFAULT_BRANDING.primary;
  const accent = branding.accent || DEFAULT_BRANDING.accent;

  const root = document.documentElement;
  root.style.setProperty('--trivena-maroon', primary);
  root.style.setProperty('--trivena-maroon-hover', adjustHex(primary, 0.16));
  root.style.setProperty('--trivena-burgundy', primary);
  root.style.setProperty('--trivena-burgundy-dark', adjustHex(primary, -0.26));
  root.style.setProperty('--trivena-burgundy-light', adjustHex(primary, 0.16));
  root.style.setProperty('--trivena-rose', adjustHex(primary, 0.28));
  root.style.setProperty('--trivena-blush', adjustHex(primary, 0.65));

  root.style.setProperty('--trivena-gold', accent);
  root.style.setProperty('--trivena-gold-dark', adjustHex(accent, -0.18));
  root.style.setProperty('--trivena-gold-light', adjustHex(accent, 0.35));
}
