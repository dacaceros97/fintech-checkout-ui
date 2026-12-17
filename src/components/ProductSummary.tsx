import type { Product } from '../types/checkout.types';
import { calculateTotal, formatCurrency } from '../utils/money';

const MIN_QUANTITY = 1;

interface ProductSummaryProps {
  product: Product;
  quantity: number;
  onQuantityChange: (nextQuantity: number) => void;
  showBuyButton: boolean;
  onStartCheckout: () => void;
  disabled?: boolean;
}

export function ProductSummary({
  product,
  quantity,
  onQuantityChange,
  showBuyButton,
  onStartCheckout,
  disabled = false,
}: ProductSummaryProps) {
  const isOutOfStock = product.stock === 0;
  const effectiveQuantity = isOutOfStock ? 0 : quantity;
  const unitPriceFormatted = formatCurrency(product.unitPrice, product.currency);
  const subtotal = calculateTotal(product.unitPrice, effectiveQuantity);
  const subtotalFormatted = formatCurrency(subtotal, product.currency);
  const totalFormatted = subtotalFormatted;

  const handleDecrement = () => {
    if (!isOutOfStock && quantity > MIN_QUANTITY) {
      onQuantityChange(quantity - 1);
    }
  };

  const handleIncrement = () => {
    if (!isOutOfStock && quantity < product.stock) {
      onQuantityChange(quantity + 1);
    }
  };

  return (
    <aside className="card summary-card" aria-labelledby="order-summary-heading">
      <div className="product-image-wrapper">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="product-image"
        />
      </div>

      <div className="summary-header">
        <div className="summary-top-row">
          <span className="summary-eyebrow">Resumen del pedido</span>
          <span
            className={`stock-badge ${isOutOfStock ? 'stock-badge-out' : 'stock-badge-available'}`}
            aria-live="polite"
          >
            {isOutOfStock ? 'Agotado' : `Stock disponible: ${product.stock}`}
          </span>
        </div>
        <h2 id="order-summary-heading" className="section-title">
          {product.name}
        </h2>
        <p className="product-description">{product.description}</p>
      </div>

      <div className="summary-unit-row">
        <span className="summary-label">Precio unitario</span>
        <span className="summary-value">{unitPriceFormatted}</span>
      </div>

      <div className="quantity-row">
        <span className="summary-label" id="quantity-label">
          Cantidad
        </span>
        <div
          className="quantity-controls"
          role="group"
          aria-labelledby="quantity-label"
        >
          <button
            type="button"
            className="qty-button"
            onClick={handleDecrement}
            disabled={disabled || isOutOfStock || quantity <= MIN_QUANTITY}
            aria-label="Disminuir cantidad"
          >
            −
          </button>
          <span className="qty-value" aria-live="polite">
            {effectiveQuantity}
          </span>
          <button
            type="button"
            className="qty-button"
            onClick={handleIncrement}
            disabled={disabled || isOutOfStock || quantity >= product.stock}
            aria-label="Aumentar cantidad"
          >
            +
          </button>
        </div>
      </div>

      <dl className="totals-list">
        <div className="totals-row">
          <dt>Subtotal</dt>
          <dd>{subtotalFormatted}</dd>
        </div>
        <div className="totals-row totals-row-final">
          <dt>Total a pagar</dt>
          <dd aria-live="polite">{totalFormatted}</dd>
        </div>
      </dl>

      {showBuyButton && (
        <button
          type="button"
          className="submit-button buy-button"
          onClick={onStartCheckout}
          disabled={disabled || isOutOfStock}
        >
          {isOutOfStock ? 'Agotado' : 'Comprar'}
        </button>
      )}

      <p className="security-note">
        Cifrado TLS de extremo a extremo. Nunca almacenamos tu número de tarjeta ni tu CVV.
      </p>
    </aside>
  );
}
