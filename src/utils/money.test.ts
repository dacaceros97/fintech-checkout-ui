import Decimal from 'decimal.js';
import { describe, expect, it } from 'vitest';
import { calculateTotal, formatCurrency } from './money';

describe('money utilities', () => {
  describe('calculateTotal', () => {
    it('calculates 49.99 * 3 without IEEE 754 floating-point drift', () => {
      const total = calculateTotal('49.99', 3);

      expect(total).toBeInstanceOf(Decimal);
      expect(total.toFixed(2)).toBe('149.97');
      expect(total.toNumber()).toBe(149.97);
    });

    it('handles decimal sums like 0.1 + 0.2 and 0.1 * 3 with exact precision', () => {
      const sum = new Decimal('0.1').plus('0.2');
      const product = calculateTotal('0.1', 3);

      expect(sum.toString()).toBe('0.3');
      expect(product.eq(sum)).toBe(true);
      expect(product.toFixed(2)).toBe('0.30');
    });

    it('returns zero when quantity is 0', () => {
      expect(calculateTotal('49.99', 0).toFixed(2)).toBe('0.00');
    });

    it('throws RangeError for negative or non-finite values', () => {
      expect(() => calculateTotal('-10.00', 1)).toThrow(RangeError);
      expect(() => calculateTotal('10.00', -2)).toThrow(RangeError);
      expect(() => calculateTotal(Number.POSITIVE_INFINITY, 1)).toThrow(RangeError);
      expect(() => calculateTotal(Number.NaN, 1)).toThrow(RangeError);
    });
  });

  describe('formatCurrency', () => {
    it('formats USD amounts by default', () => {
      expect(formatCurrency('149.97')).toBe('$149.97');
      expect(formatCurrency(new Decimal('49.99'))).toBe('$49.99');
    });

    it('rounds half-up accurately before formatting', () => {
      expect(formatCurrency('1.005')).toBe('$1.01');
    });

    it('supports custom currency and locale', () => {
      const formatted = formatCurrency('100', 'EUR', 'es-ES');
      expect(formatted).toContain('100,00');
      expect(formatted).toContain('€');
    });

    it('throws RangeError for non-finite amounts', () => {
      expect(() => formatCurrency(Number.NaN)).toThrow(RangeError);
    });
  });
});
