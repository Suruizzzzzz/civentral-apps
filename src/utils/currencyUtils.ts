/**
 * Civentral Mobile Apps - Central Currency Formatting Utility
 * Standard format: ₱1,234.56
 */

/**
 * Format numeric or string amount as Philippine Peso with two decimal places.
 * e.g., 5000 -> "₱5,000.00"
 */
export function formatCurrency(
  amount?: number | string | null,
  fallback = '—'
): string {
  if (amount === undefined || amount === null || amount === '') {
    return fallback;
  }

  const num =
    typeof amount === 'number'
      ? amount
      : Number(String(amount).replace(/[^0-9.-]/g, ''));

  if (isNaN(num)) {
    return fallback;
  }

  return `₱${num.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
