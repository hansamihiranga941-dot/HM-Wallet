import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidInternationalPhone, normalizeInternationalPhone, PHONE_COUNTRIES } from './phoneCountries.ts';

test('phone input is normalized to E.164 for selected calling code', () => {
  assert.equal(normalizeInternationalPhone('+94', '077 123 4567'), '+94771234567');
  assert.equal(normalizeInternationalPhone('+44', '020 7946 0958'), '+442079460958');
});

test('international phone validation accepts E.164 length and rejects malformed numbers', () => {
  assert.equal(isValidInternationalPhone('+94771234567'), true);
  assert.equal(isValidInternationalPhone('+442079460958'), true);
  assert.equal(isValidInternationalPhone('0771234567'), false);
  assert.equal(isValidInternationalPhone('+1'), false);
  assert.equal(isValidInternationalPhone('+0123456789'), false);
});

test('country picker includes Sri Lanka default and international calling codes', () => {
  assert.equal(PHONE_COUNTRIES[0].iso, 'LK');
  assert.equal(PHONE_COUNTRIES.some((country) => country.iso === 'US'), true);
  assert.equal(PHONE_COUNTRIES.some((country) => country.iso === 'GB'), true);
});
