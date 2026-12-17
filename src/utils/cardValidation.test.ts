import { describe, expect, it } from 'vitest';
import {
  detectCardBrand,
  extractLast4,
  formatCardNumber,
  isValidLuhn,
  validateCardholderName,
  validateCvv,
  validateEmail,
  validateExpiry,
} from './cardValidation';

describe('cardValidation utilities', () => {
  describe('detectCardBrand', () => {
    it('detects Visa cards starting with 4', () => {
      expect(detectCardBrand('4242 4242 4242 4242')).toBe('visa');
      expect(detectCardBrand('4')).toBe('visa');
    });

    it('detects Mastercard in 51-55 and 2221-2720 ranges', () => {
      expect(detectCardBrand('5100 0000 0000 0000')).toBe('mastercard');
      expect(detectCardBrand('5555 5555 5555 4444')).toBe('mastercard');
      expect(detectCardBrand('2221 0000 0000 0009')).toBe('mastercard');
      expect(detectCardBrand('2720 9999 9999 9999')).toBe('mastercard');
      expect(detectCardBrand('2220 0000 0000 0000')).toBe('unknown');
      expect(detectCardBrand('2721 0000 0000 0000')).toBe('unknown');
    });

    it('detects American Express starting with 34 or 37', () => {
      expect(detectCardBrand('3400 0000 0000 009')).toBe('amex');
      expect(detectCardBrand('3782 8224 6310 005')).toBe('amex');
    });

    it('returns unknown for unrecognized or empty inputs', () => {
      expect(detectCardBrand('')).toBe('unknown');
      expect(detectCardBrand('6011 1111 1111 1117')).toBe('unknown');
      expect(detectCardBrand('3500 0000 0000 0000')).toBe('unknown');
    });
  });

  describe('isValidLuhn', () => {
    it('returns true for valid Luhn numbers between 13 and 19 digits', () => {
      expect(isValidLuhn('4242424242424242')).toBe(true);
      expect(isValidLuhn('4242 4242 4242 4242')).toBe(true);
      expect(isValidLuhn('378282246310005')).toBe(true);
      expect(isValidLuhn('5555555555554444')).toBe(true);
      expect(isValidLuhn('4000000000020000')).toBe(true);
      expect(isValidLuhn('4000000000069999')).toBe(true);
    });

    it('returns false for invalid Luhn checksum or non-numeric characters', () => {
      expect(isValidLuhn('4242424242424241')).toBe(false);
      expect(isValidLuhn('4242abcd42424242')).toBe(false);
    });

    it('returns false for lengths outside 13 to 19 digits', () => {
      expect(isValidLuhn('424242424242')).toBe(false);
      expect(isValidLuhn('42424242424242424242')).toBe(false);
    });
  });

  describe('formatCardNumber', () => {
    it('strips non-digits, groups by 4, and caps at 19 digits', () => {
      expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242');
      expect(formatCardNumber('42a42-42b42')).toBe('4242 4242');
      expect(formatCardNumber('12345678901234567890123')).toBe(
        '1234 5678 9012 3456 789',
      );
      expect(formatCardNumber('')).toBe('');
    });
  });

  describe('validateExpiry', () => {
    const fixedNow = new Date(2026, 5, 15);

    it('accepts future dates and the current month', () => {
      expect(validateExpiry('06/26', fixedNow)).toBe(true);
      expect(validateExpiry('07/26', fixedNow)).toBe(true);
      expect(validateExpiry('01/29', fixedNow)).toBe(true);
    });

    it('rejects expired dates', () => {
      expect(validateExpiry('05/26', fixedNow)).toBe(false);
      expect(validateExpiry('12/25', fixedNow)).toBe(false);
    });

    it('rejects invalid months and malformed strings', () => {
      expect(validateExpiry('00/28', fixedNow)).toBe(false);
      expect(validateExpiry('13/28', fixedNow)).toBe(false);
      expect(validateExpiry('6/28', fixedNow)).toBe(false);
      expect(validateExpiry('06/2028', fixedNow)).toBe(false);
      expect(validateExpiry('ab/cd', fixedNow)).toBe(false);
    });
  });

  describe('validateCvv', () => {
    it('requires 4 digits for Amex and 3 digits for other brands', () => {
      expect(validateCvv('1234', 'amex')).toBe(true);
      expect(validateCvv('123', 'amex')).toBe(false);
      expect(validateCvv('123', 'visa')).toBe(true);
      expect(validateCvv('123', 'mastercard')).toBe(true);
      expect(validateCvv('123', 'unknown')).toBe(true);
      expect(validateCvv('1234', 'visa')).toBe(false);
      expect(validateCvv('12a', 'visa')).toBe(false);
    });
  });

  describe('validateCardholderName', () => {
    it('accepts names with accents, ñ/Ñ, and spaces with at least 3 chars', () => {
      expect(validateCardholderName('María Núñez')).toBe(true);
      expect(validateCardholderName('  José Ángel Peña  ')).toBe(true);
      expect(validateCardholderName('Ana')).toBe(true);
    });

    it('rejects short names, numbers, or symbols', () => {
      expect(validateCardholderName('Al')).toBe(false);
      expect(validateCardholderName('   ')).toBe(false);
      expect(validateCardholderName('Juan123')).toBe(false);
      expect(validateCardholderName('Ana_Pérez')).toBe(false);
    });
  });

  describe('validateEmail', () => {
    it('validates well-formed emails and rejects invalid formats', () => {
      expect(validateEmail('maria@vaultpay.io')).toBe(true);
      expect(validateEmail('user.name+tag@sub.domain.co')).toBe(true);
      expect(validateEmail('invalid-email')).toBe(false);
      expect(validateEmail('user@localhost')).toBe(false);
      expect(validateEmail('user@.com')).toBe(false);
      expect(validateEmail('user..name@example.com')).toBe(false);
    });
  });

  describe('extractLast4', () => {
    it('returns only the last 4 clean digits', () => {
      expect(extractLast4('4242 4242 4242 1234')).toBe('1234');
      expect(extractLast4('4242-4242-4242-9876')).toBe('9876');
      expect(extractLast4('12')).toBe('12');
    });
  });
});
