const CURRENCY_KEY = 'hmwallet_currency';

const COUNTRY_CURRENCIES: Record<string, string> = {
  LK: 'LKR', US: 'USD', CA: 'CAD', GB: 'GBP', IN: 'INR', AU: 'AUD', NZ: 'NZD',
  AE: 'AED', SA: 'SAR', QA: 'QAR', KW: 'KWD', OM: 'OMR', BH: 'BHD', SG: 'SGD',
  MY: 'MYR', JP: 'JPY', KR: 'KRW', CN: 'CNY', HK: 'HKD', PH: 'PHP', ID: 'IDR',
  TH: 'THB', BD: 'BDT', PK: 'PKR', NP: 'NPR', MV: 'MVR', DE: 'EUR', FR: 'EUR',
  IT: 'EUR', ES: 'EUR', NL: 'EUR', CH: 'CHF', SE: 'SEK', NO: 'NOK', IE: 'EUR',
  RU: 'RUB', TR: 'TRY', ZA: 'ZAR', NG: 'NGN', KE: 'KES', GH: 'GHS', EG: 'EGP',
  BR: 'BRL', MX: 'MXN', AR: 'ARS', CL: 'CLP', CO: 'COP',
};

const CURRENCY_COUNTRIES: Record<string, string> = {
  AED: 'AE', AUD: 'AU', BDT: 'BD', BRL: 'BR', CAD: 'CA', CHF: 'CH', CNY: 'CN',
  EUR: 'EU', GBP: 'GB', HKD: 'HK', IDR: 'ID', INR: 'IN', JPY: 'JP', KRW: 'KR',
  KWD: 'KW', LKR: 'LK', MVR: 'MV', MYR: 'MY', NPR: 'NP', NZD: 'NZ', OMR: 'OM',
  PHP: 'PH', PKR: 'PK', QAR: 'QA', SAR: 'SA', SGD: 'SG', THB: 'TH', TRY: 'TR',
  USD: 'US', ZAR: 'ZA', BHD: 'BH', RUB: 'RU', SEK: 'SE', NOK: 'NO', NGN: 'NG',
  KES: 'KE', GHS: 'GH', EGP: 'EG', MXN: 'MX', ARS: 'AR', CLP: 'CL', COP: 'CO',
  XOF: 'SN', XAF: 'CM',
};

/** Approximate a currency's issuing country/area with its flag for selectors. */
export function getCurrencyFlag(code: string): string {
  const iso = CURRENCY_COUNTRIES[code.toUpperCase()];
  if (!iso) return '🌐';
  return String.fromCodePoint(...[...iso].map((letter) => 127397 + letter.charCodeAt(0)));
}

/** Suggest a likely currency from the signup phone country; the user can still choose another. */
export function getCurrencyForCountry(countryIso: string): string | null {
  return COUNTRY_CURRENCIES[countryIso.toUpperCase()] || null;
}

const FALLBACK_CURRENCIES = [
  'AED', 'AUD', 'BDT', 'BRL', 'CAD', 'CHF', 'CNY', 'EUR', 'GBP', 'HKD', 'IDR',
  'INR', 'JPY', 'KRW', 'KWD', 'LKR', 'MVR', 'MYR', 'NPR', 'NZD', 'OMR', 'PHP',
  'PKR', 'QAR', 'SAR', 'SGD', 'THB', 'TRY', 'USD', 'ZAR', 'BHD', 'RUB', 'SEK', 'NOK', 'NGN', 'KES', 'GHS', 'EGP', 'MXN', 'ARS', 'CLP', 'COP', 'XOF', 'XAF',
];

export function getSupportedCurrencies(): string[] {
  try {
    const intl = Intl as typeof Intl & { supportedValuesOf?: (key: 'currency') => string[] };
    const values = intl.supportedValuesOf?.('currency');
    return values?.length ? [...new Set([...values, 'LKR'])].sort() : FALLBACK_CURRENCIES;
  } catch {
    return FALLBACK_CURRENCIES;
  }
}

export function getCurrency(): string {
  try {
    const code = localStorage.getItem(CURRENCY_KEY)?.toUpperCase();
    if (code && /^[A-Z]{3}$/.test(code) && getSupportedCurrencies().includes(code)) return code;
  } catch {}
  return 'LKR';
}

export function setCurrency(code: string): void {
  if (!getSupportedCurrencies().includes(code)) return;
  try { localStorage.setItem(CURRENCY_KEY, code); } catch {}
}

export function getCurrencyName(code: string, locale = 'en'): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'currency' }).of(code) || code;
  } catch { return code; }
}
