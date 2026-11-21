/**
 * RealityCheck - Analytical Formatters
 * Formats numbers, currencies (INR), percentages, and time/unit dimensions for the analytical presentation layer.
 */

/**
 * Formats a numeric value into Indian currency format (INR).
 * Example: 10000 -> ₹10,000; 100000 -> ₹1,00,000; 1000000 -> ₹10,00,000
 */
export function formatINR(
  val: number,
  options?: {
    maximumFractionDigits?: number;
    minimumFractionDigits?: number;
    showSign?: boolean;
  }
): string {
  if (!Number.isFinite(val)) return '₹0';

  const isInteger = Number.isInteger(val);
  const maxDigits = options?.maximumFractionDigits ?? 2;
  const minDigits = Math.min(
    maxDigits,
    options?.minimumFractionDigits ?? (isInteger ? 0 : 2)
  );

  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  });

  const formatted = formatter.format(Math.abs(val));

  if (val < 0) {
    return `-${formatted}`;
  }

  if (options?.showSign && val > 0) {
    return `+${formatted}`;
  }

  return formatted;
}

/**
 * Formats numbers in a compact Indian notation for chart axis ticks.
 * Example: 5000 -> ₹5k; 250000 -> ₹2.5L; 15000000 -> ₹1.5 Cr
 */
export function formatCompactINR(val: number): string {
  if (!Number.isFinite(val) || val === 0) return '₹0';

  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';

  if (abs >= 10_000_000) {
    const cr = abs / 10_000_000;
    return `${sign}₹${cr.toFixed(cr >= 10 ? 0 : 1).replace(/\.0$/, '')} Cr`;
  }

  if (abs >= 100_000) {
    const l = abs / 100_000;
    return `${sign}₹${l.toFixed(l >= 10 ? 0 : 1).replace(/\.0$/, '')} L`;
  }

  if (abs >= 1_000) {
    const k = abs / 1_000;
    return `${sign}₹${k.toFixed(k >= 10 ? 0 : 1).replace(/\.0$/, '')}k`;
  }

  return `${sign}₹${abs}`;
}

/**
 * Formats percentages with % suffix.
 */
export function formatPercent(val: number, maxDecimals: number = 1): string {
  if (!Number.isFinite(val)) return '0%';
  const rounded = Number.isInteger(val) ? val : Number(val.toFixed(maxDecimals));
  return `${rounded}%`;
}

/**
 * Formats duration in years.
 */
export function formatYears(val: number): string {
  if (!Number.isFinite(val)) return '0 years';
  return `${val} ${val === 1 ? 'year' : 'years'}`;
}

/**
 * Formats duration in weeks.
 */
export function formatWeeks(val: number): string {
  if (!Number.isFinite(val)) return '0 weeks';
  return `${val} ${val === 1 ? 'week' : 'weeks'}`;
}

/**
 * Formats study or work hours.
 */
export function formatHours(val: number, maxDecimals: number = 1): string {
  if (!Number.isFinite(val)) return '0 hrs';
  const rounded = Number.isInteger(val) ? val : Number(val.toFixed(maxDecimals));
  return `${rounded} ${rounded === 1 ? 'hr' : 'hrs'}`;
}

/**
 * Formats study or calendar days.
 */
export function formatDays(val: number, maxDecimals: number = 1): string {
  if (!Number.isFinite(val)) return '0 days';
  const rounded = Number.isInteger(val) ? val : Number(val.toFixed(maxDecimals));
  return `${rounded} ${rounded === 1 ? 'day' : 'days'}`;
}

/**
 * Formats units sold or produced.
 */
export function formatUnits(val: number): string {
  if (!Number.isFinite(val)) return '0 units';
  const formatted = new Intl.NumberFormat('en-IN').format(val);
  return `${formatted} ${val === 1 ? 'unit' : 'units'}`;
}

/**
 * Formats general numbers with locale commas.
 */
export function formatNumber(val: number, maxDecimals: number = 2): string {
  if (!Number.isFinite(val)) return '0';
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: maxDecimals,
  }).format(val);
}
