import { useState } from 'react';
import vaultKeyImage from './assets/vault-key-pro.svg';
import { OrderReceipt } from './components/OrderReceipt';
import { PaymentForm } from './components/PaymentForm';
import { ProductSummary } from './components/ProductSummary';
import type { PaymentResult, Product } from './types/checkout.types';
import { calculateTotal, formatCurrency } from './utils/money';
import './App.css';

const INITIAL_PRODUCT: Product = {
  id: 'vault-key-pro',
  name: 'VaultKey Pro FIDO2',
  description:
    'Llave física FIDO2 / WebAuthn con chip seguro certificado para autenticación bancaria y corporativa.',
  imageUrl: vaultKeyImage,
  unitPrice: '49.99',
  currency: 'USD',
  stock: 5,
};

interface AppProps {
  paymentDelayMs?: number;
}

export function App({ paymentDelayMs }: AppProps = {}) {
  const [product, setProduct] = useState<Product>(INITIAL_PRODUCT);
  const [quantity, setQuantity] = useState(INITIAL_PRODUCT.stock > 0 ? 1 : 0);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [receipt, setReceipt] = useState<PaymentResult | null>(null);

  const effectiveQuantity = product.stock === 0 ? 0 : quantity;
  const total = calculateTotal(product.unitPrice, effectiveQuantity);
  const totalFormatted = formatCurrency(total, product.currency);

  const handlePaymentSuccess = (result: PaymentResult) => {
    setProduct((prev) => ({
      ...prev,
      stock: Math.max(0, prev.stock - result.quantity),
    }));
    setReceipt(result);
    setIsCheckoutOpen(false);
  };

  const handleNewPurchase = () => {
    setReceipt(null);
    setIsCheckoutOpen(false);
    setIsProcessing(false);
    setQuantity(product.stock > 0 ? 1 : 0);
  };

  return (
    <div className="page-shell">
      <header className="page-header">
        <div className="brand-mark">
          <span className="brand-dot" aria-hidden="true" />
          <span className="brand-name">VaultPay</span>
        </div>
        <span className="header-badge">Checkout seguro</span>
      </header>

      <main className="page-main">
        {receipt ? (
          <div className="receipt-container">
            <OrderReceipt result={receipt} onNewPurchase={handleNewPurchase} />
          </div>
        ) : isCheckoutOpen ? (
          <div className="checkout-grid">
            <ProductSummary
              product={product}
              quantity={effectiveQuantity}
              onQuantityChange={setQuantity}
              showBuyButton={false}
              onStartCheckout={() => setIsCheckoutOpen(true)}
              disabled={isProcessing}
            />
            <PaymentForm
              product={product}
              quantity={effectiveQuantity}
              totalFormatted={totalFormatted}
              onSuccess={handlePaymentSuccess}
              onCancel={() => setIsCheckoutOpen(false)}
              onSubmittingChange={setIsProcessing}
              paymentDelayMs={paymentDelayMs}
            />
          </div>
        ) : (
          <div className="product-stage">
            <ProductSummary
              product={product}
              quantity={effectiveQuantity}
              onQuantityChange={setQuantity}
              showBuyButton={true}
              onStartCheckout={() => setIsCheckoutOpen(true)}
              disabled={isProcessing}
            />
          </div>
        )}
      </main>
    </div>
  );
}
