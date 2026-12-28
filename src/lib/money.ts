// Money is always stored as whole minor units (cents / satang) so totals never drift.

/** Parse user input like "120", "120.5" or "1,250.75" into minor units. Returns null if invalid. */
export function parseAmount(input: string): number | null {
  const cleaned = input.replace(/[,\s]/g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'));
}

/** Format minor units for an input field, e.g. 12050 -> "120.50", 12000 -> "120". */
export function toInputString(cents: number): string {
  const whole = Math.trunc(cents / 100);
  const frac = Math.abs(cents % 100);
  return frac === 0 ? String(whole) : `${whole}.${String(frac).padStart(2, '0')}`;
}

/**
 * Format minor units for display with the household currency, e.g. "฿1,250" or "฿1,250.50".
 * Whole amounts leave out the ".00" so the screens stay easy to scan.
 */
export function formatMoney(cents: number, currency: string): string {
  const digits = cents % 100 === 0 ? 0 : 2;
  const options = { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits } as const;
  // Prefer the short symbol ("฿", not "THB"); some phones don't support asking for it.
  for (const extra of [{ currencyDisplay: 'narrowSymbol' } as const, {}]) {
    try {
      return new Intl.NumberFormat(undefined, { ...options, ...extra }).format(cents / 100);
    } catch {
      // Try the next, simpler format.
    }
  }
  return `${(cents / 100).toFixed(digits)} ${currency}`;
}

/** Just the currency symbol, e.g. "฿". */
export function currencySymbol(currency: string): string {
  return formatMoney(0, currency).replace(/[\d.,\s]/g, '') || currency;
}
