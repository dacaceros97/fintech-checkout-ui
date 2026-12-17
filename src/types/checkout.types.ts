import type { CardBrand } from '../utils/cardValidation';

export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  unitPrice: string;
  currency: string;
  stock: number;
}

export interface PaymentFormValues {
  cardholderName: string;
  email: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
}

export type PaymentFormField = keyof PaymentFormValues;

export type PaymentFormErrors = Partial<Record<PaymentFormField, string>>;

export interface PaymentRequest extends PaymentFormValues {
  product: Product;
  quantity: number;
}

export interface PaymentResult {
  transactionId: string;
  timestamp: string;
  last4: string;
  brand: CardBrand;
  totalFormatted: string;
  email: string;
  productName: string;
  quantity: number;
}

export type PaymentErrorCode = 'CARD_DECLINED' | 'NETWORK_ERROR';

export interface PaymentError {
  code: PaymentErrorCode;
  message: string;
}

export function isPaymentError(error: unknown): error is PaymentError {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const candidate = error as { code?: unknown; message?: unknown };
  return (
    (candidate.code === 'CARD_DECLINED' || candidate.code === 'NETWORK_ERROR') &&
    typeof candidate.message === 'string'
  );
}
