import type { PaymentError, PaymentRequest, PaymentResult } from '../types/checkout.types';
import { detectCardBrand, extractLast4 } from '../utils/cardValidation';
import { calculateTotal, formatCurrency } from '../utils/money';

const DEFAULT_DELAY_MS = 1500;
const DECLINED_TEST_CARD = '4000000000000002';

function delay(ms: number): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function generateTransactionId(): string {
  const timePart = Date.now().toString(36).toUpperCase();
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `TXN-${timePart}-${randomPart}`;
}

export async function processPayment(
  request: PaymentRequest,
  delayMs: number = DEFAULT_DELAY_MS,
): Promise<PaymentResult> {
  await delay(delayMs);

  const cleanDigits = request.cardNumber.replace(/\D/g, '');

  if (cleanDigits === DECLINED_TEST_CARD || cleanDigits.endsWith('0000')) {
    const declinedError: PaymentError = {
      code: 'CARD_DECLINED',
      message: 'Pago rechazado por el emisor. Verifica tus fondos o intenta con otra tarjeta.',
    };
    throw declinedError;
  }

  if (cleanDigits.endsWith('9999')) {
    const networkError: PaymentError = {
      code: 'NETWORK_ERROR',
      message: 'Error de conexión con la pasarela de pago. Intenta nuevamente.',
    };
    throw networkError;
  }

  const total = calculateTotal(request.product.unitPrice, request.quantity);

  return {
    transactionId: generateTransactionId(),
    timestamp: new Date().toISOString(),
    last4: extractLast4(cleanDigits),
    brand: detectCardBrand(cleanDigits),
    totalFormatted: formatCurrency(total, request.product.currency),
    email: request.email.trim(),
    productName: request.product.name,
    quantity: request.quantity,
  };
}
