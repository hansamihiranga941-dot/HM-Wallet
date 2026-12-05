export interface PhoneCountry {
  iso: string;
  name: string;
  flag: string;
  dialCode: string;
}

// Widely used country calling codes, kept in a simple client-side list so signup
// works in the web app and the offline-capable Android shell without extra SDKs.
export const PHONE_COUNTRIES: PhoneCountry[] = [
  { iso: 'LK', name: 'Sri Lanka', flag: '🇱🇰', dialCode: '+94' },
  { iso: 'US', name: 'United States', flag: '🇺🇸', dialCode: '+1' },
  { iso: 'CA', name: 'Canada', flag: '🇨🇦', dialCode: '+1' },
  { iso: 'GB', name: 'United Kingdom', flag: '🇬🇧', dialCode: '+44' },
  { iso: 'IN', name: 'India', flag: '🇮🇳', dialCode: '+91' },
  { iso: 'AU', name: 'Australia', flag: '🇦🇺', dialCode: '+61' },
  { iso: 'NZ', name: 'New Zealand', flag: '🇳🇿', dialCode: '+64' },
  { iso: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', dialCode: '+971' },
  { iso: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', dialCode: '+966' },
  { iso: 'QA', name: 'Qatar', flag: '🇶🇦', dialCode: '+974' },
  { iso: 'KW', name: 'Kuwait', flag: '🇰🇼', dialCode: '+965' },
  { iso: 'OM', name: 'Oman', flag: '🇴🇲', dialCode: '+968' },
  { iso: 'BH', name: 'Bahrain', flag: '🇧🇭', dialCode: '+973' },
  { iso: 'SG', name: 'Singapore', flag: '🇸🇬', dialCode: '+65' },
  { iso: 'MY', name: 'Malaysia', flag: '🇲🇾', dialCode: '+60' },
  { iso: 'JP', name: 'Japan', flag: '🇯🇵', dialCode: '+81' },
  { iso: 'KR', name: 'South Korea', flag: '🇰🇷', dialCode: '+82' },
  { iso: 'CN', name: 'China', flag: '🇨🇳', dialCode: '+86' },
  { iso: 'HK', name: 'Hong Kong', flag: '🇭🇰', dialCode: '+852' },
  { iso: 'PH', name: 'Philippines', flag: '🇵🇭', dialCode: '+63' },
  { iso: 'ID', name: 'Indonesia', flag: '🇮🇩', dialCode: '+62' },
  { iso: 'TH', name: 'Thailand', flag: '🇹🇭', dialCode: '+66' },
  { iso: 'BD', name: 'Bangladesh', flag: '🇧🇩', dialCode: '+880' },
  { iso: 'PK', name: 'Pakistan', flag: '🇵🇰', dialCode: '+92' },
  { iso: 'NP', name: 'Nepal', flag: '🇳🇵', dialCode: '+977' },
  { iso: 'MV', name: 'Maldives', flag: '🇲🇻', dialCode: '+960' },
  { iso: 'DE', name: 'Germany', flag: '🇩🇪', dialCode: '+49' },
  { iso: 'FR', name: 'France', flag: '🇫🇷', dialCode: '+33' },
  { iso: 'IT', name: 'Italy', flag: '🇮🇹', dialCode: '+39' },
  { iso: 'ES', name: 'Spain', flag: '🇪🇸', dialCode: '+34' },
  { iso: 'NL', name: 'Netherlands', flag: '🇳🇱', dialCode: '+31' },
  { iso: 'CH', name: 'Switzerland', flag: '🇨🇭', dialCode: '+41' },
  { iso: 'SE', name: 'Sweden', flag: '🇸🇪', dialCode: '+46' },
  { iso: 'NO', name: 'Norway', flag: '🇳🇴', dialCode: '+47' },
  { iso: 'IE', name: 'Ireland', flag: '🇮🇪', dialCode: '+353' },
  { iso: 'RU', name: 'Russia', flag: '🇷🇺', dialCode: '+7' },
  { iso: 'TR', name: 'Türkiye', flag: '🇹🇷', dialCode: '+90' },
  { iso: 'ZA', name: 'South Africa', flag: '🇿🇦', dialCode: '+27' },
  { iso: 'NG', name: 'Nigeria', flag: '🇳🇬', dialCode: '+234' },
  { iso: 'KE', name: 'Kenya', flag: '🇰🇪', dialCode: '+254' },
  { iso: 'GH', name: 'Ghana', flag: '🇬🇭', dialCode: '+233' },
  { iso: 'EG', name: 'Egypt', flag: '🇪🇬', dialCode: '+20' },
  { iso: 'BR', name: 'Brazil', flag: '🇧🇷', dialCode: '+55' },
  { iso: 'MX', name: 'Mexico', flag: '🇲🇽', dialCode: '+52' },
  { iso: 'AR', name: 'Argentina', flag: '🇦🇷', dialCode: '+54' },
  { iso: 'CL', name: 'Chile', flag: '🇨🇱', dialCode: '+56' },
  { iso: 'CO', name: 'Colombia', flag: '🇨🇴', dialCode: '+57' },
];

export function normalizeInternationalPhone(dialCode: string, nationalNumber: string): string {
  const national = nationalNumber.replace(/\D/g, '').replace(/^0+/, '');
  return `${dialCode}${national}`;
}

export function isValidInternationalPhone(phone: string): boolean {
  return /^\+[1-9]\d{6,14}$/.test(phone);
}
