import type { PaymentResult } from '../types/checkout.types';
import type { CardBrand } from '../utils/cardValidation';

const BRAND_DISPLAY_NAMES: Record<CardBrand, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'American Express',
  unknown: 'Tarjeta',
};

function formatReceiptDate(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }

  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

interface OrderReceiptProps {
  result: PaymentResult;
  onNewPurchase: () => void;
}

export function OrderReceipt({ result, onNewPurchase }: OrderReceiptProps) {
  return (
    <section className="card receipt-card" aria-labelledby="receipt-heading">
      <div className="receipt-status">
        <span className="receipt-icon" aria-hidden="true">
          ✓
        </span>
        <div>
          <span className="receipt-eyebrow">Pago confirmado</span>
          <h2 id="receipt-heading" className="section-title">
            Transacción aprobada
          </h2>
        </div>
      </div>

      <dl className="receipt-details">
        <div className="receipt-row">
          <dt>Número de transacción</dt>
          <dd className="mono-text">{result.transactionId}</dd>
        </div>
        <div className="receipt-row">
          <dt>Fecha</dt>
          <dd>{formatReceiptDate(result.timestamp)}</dd>
        </div>
        <div className="receipt-row">
          <dt>Producto</dt>
          <dd>{result.productName}</dd>
        </div>
        <div className="receipt-row">
          <dt>Cantidad</dt>
          <dd>{result.quantity}</dd>
        </div>
        <div className="receipt-row">
          <dt>Método de pago</dt>
          <dd className="mono-text">
            {BRAND_DISPLAY_NAMES[result.brand]} •••• {result.last4}
          </dd>
        </div>
        <div className="receipt-row">
          <dt>Comprobante enviado a</dt>
          <dd>{result.email}</dd>
        </div>
        <div className="receipt-row receipt-row-total">
          <dt>Total pagado</dt>
          <dd>{result.totalFormatted}</dd>
        </div>
      </dl>

      <button type="button" className="secondary-button" onClick={onNewPurchase}>
        Realizar otra compra
      </button>
    </section>
  );
}
