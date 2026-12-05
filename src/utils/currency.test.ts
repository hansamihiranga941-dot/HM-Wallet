import test from 'node:test';
import assert from 'node:assert/strict';
import { getCurrencyForCountry, getSupportedCurrencies } from './currency.ts';

test('signup country suggests the corresponding currency', () => {
  assert.equal(getCurrencyForCountry('LK'), 'LKR');
  assert.equal(getCurrencyForCountry('US'), 'USD');
  assert.equal(getCurrencyForCountry('GB'), 'GBP');
  assert.equal(getCurrencyForCountry('IN'), 'INR');
});

test('unknown country codes do not silently select an unrelated currency', () => {
  assert.equal(getCurrencyForCountry('OTHER'), null);
  assert.equal(getCurrencyForCountry(''), null);
});

test('all currencies suggested for supported signup countries are selectable', async () => {
  const currencyModule = await import('./currency.ts');
  const countryCodes = ['LK', 'US', 'CA', 'GB', 'IN', 'AU', 'NZ', 'AE', 'SA', 'QA', 'KW', 'OM', 'BH', 'SG', 'MY', 'JP', 'KR', 'CN', 'HK', 'PH', 'ID', 'TH', 'BD', 'PK', 'NP', 'MV', 'DE', 'FR', 'IT', 'ES', 'NL', 'CH', 'SE', 'NO', 'IE', 'RU', 'TR', 'ZA', 'NG', 'KE', 'GH', 'EG', 'BR', 'MX', 'AR', 'CL', 'CO'];
  const supported = getSupportedCurrencies();
  for (const country of countryCodes) {
    const currency = currencyModule.getCurrencyForCountry(country);
    assert.ok(currency && supported.includes(currency), `${country} should suggest a selectable currency`);
  }
});
