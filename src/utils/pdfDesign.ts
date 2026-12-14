/** Shared visual language for every HM Wallet PDF export. */
export const PDF_THEME = {
  paper: '#FBF8F0',
  white: '#FFFFFF',
  forest: '#183D32',
  forestDeep: '#102D25',
  sage: '#E8EFE5',
  champagne: '#B79A67',
  olive: '#29372F',
  muted: '#66746A',
  rule: '#DEDCCE',
  income: '#18764F',
  expense: '#AD4F3C',
  transfer: '#546A5D',
} as const;

export const PDF_FONT = '"Noto Sans Sinhala", "Plus Jakarta Sans", Arial, sans-serif';

export function formatPdfCurrency(value: number, currencyCode: string, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency', currency: currencyCode,
      minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currencyCode} ${value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
}
