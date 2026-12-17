import Decimal from 'decimal.js';

export type MoneyInput = Decimal.Value;

export function calculateTotal(unitPrice: MoneyInput, quantity: MoneyInput): Decimal {
  const price = new Decimal(unitPrice);
  const qty = new Decimal(quantity);

  if (!price.isFinite() || !qty.isFinite() || price.isNegative() || qty.isNegative()) {
    throw new RangeError('Unit price and quantity must be finite non-negative numbers');
  }

  return price.mul(qty);
}

export function formatCurrency(
  amount: MoneyInput,
  currency = 'USD',
  locale = 'en-US',
): string {
  const value = new Decimal(amount);

  if (!value.isFinite()) {
    throw new RangeError('Amount must be a finite number');
  }

  const rounded = value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(rounded);
}
