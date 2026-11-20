// TRIVENA Formatting Utilities

/**
 * Formats numbers into Indian Rupee currency strings (e.g. ₹1,234.50)
 */
export function formatMoney(amount: number | string | undefined | null): string {
  const num = Number(amount || 0);
  return '₹' + num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Formats an amount without decimal digits if clean, or with 2 decimals
 */
export function formatTagPrice(amount: number | string | undefined | null): string {
  const num = Number(amount || 0);
  return '₹' + num.toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  });
}

/**
 * Formats an ISO date string into DD-MM-YYYY format
 */
export function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr;
  }
}

/**
 * Formats numbers into compact thousands / lakhs
 */
export function formatCompactNumber(num: number): string {
  if (num >= 10000000) return (num / 10000000).toFixed(1) + ' Cr';
  if (num >= 100000) return (num / 100000).toFixed(1) + ' L';
  if (num >= 1000) return (num / 1000).toFixed(1) + ' k';
  return num.toString();
}
