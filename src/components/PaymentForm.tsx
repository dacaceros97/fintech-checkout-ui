import { useState, type FormEvent } from 'react';
import { processPayment } from '../services/paymentService';
import {
  isPaymentError,
  type PaymentError,
  type PaymentFormErrors,
  type PaymentFormField,
  type PaymentFormValues,
  type PaymentResult,
  type Product,
} from '../types/checkout.types';
import {
  detectCardBrand,
  formatCardNumber,
  isValidLuhn,
  validateCardholderName,
  validateCvv,
  validateEmail,
  validateExpiry,
  type CardBrand,
} from '../utils/cardValidation';

const INITIAL_VALUES: PaymentFormValues = {
  cardholderName: '',
  email: '',
  cardNumber: '',
  expiry: '',
  cvv: '',
};

const BRAND_LABELS: Record<Exclude<CardBrand, 'unknown'>, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'Amex',
};

function formatExpiryInput(rawValue: string, previousValue: string): string {
  const digits = rawValue.replace(/\D/g, '').slice(0, 4);

  if (digits.length === 0) {
    return '';
  }

  if (digits.length > 2) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  if (digits.length === 2 && rawValue.length > previousValue.length) {
    return `${digits}/`;
  }

  return digits;
}

function validateField(
  field: PaymentFormField,
  values: PaymentFormValues,
): string | undefined {
  switch (field) {
    case 'cardholderName':
      if (!validateCardholderName(values.cardholderName)) {
        return 'Ingresa un nombre válido (solo letras y espacios, mínimo 3 caracteres).';
      }
      return undefined;

    case 'email':
      if (!validateEmail(values.email)) {
        return 'Ingresa un correo electrónico válido.';
      }
      return undefined;

    case 'cardNumber':
      if (!isValidLuhn(values.cardNumber)) {
        return 'Ingresa un número de tarjeta válido.';
      }
      return undefined;

    case 'expiry':
      if (!validateExpiry(values.expiry)) {
        return 'Ingresa una fecha válida y vigente en formato MM/AA.';
      }
      return undefined;

    case 'cvv': {
      const brand = detectCardBrand(values.cardNumber);
      if (!validateCvv(values.cvv, brand)) {
        return brand === 'amex'
          ? 'El CVV de American Express debe tener 4 dígitos.'
          : 'El CVV debe tener 3 dígitos.';
      }
      return undefined;
    }
  }
}

function validateAllFields(values: PaymentFormValues): PaymentFormErrors {
  const fields: PaymentFormField[] = [
    'cardholderName',
    'email',
    'cardNumber',
    'expiry',
    'cvv',
  ];
  const nextErrors: PaymentFormErrors = {};

  for (const field of fields) {
    const message = validateField(field, values);
    if (message) {
      nextErrors[field] = message;
    }
  }

  return nextErrors;
}

interface PaymentFormProps {
  product: Product;
  quantity: number;
  totalFormatted: string;
  onSuccess: (result: PaymentResult) => void;
  onCancel?: () => void;
  onSubmittingChange?: (isSubmitting: boolean) => void;
  paymentDelayMs?: number;
}

export function PaymentForm({
  product,
  quantity,
  totalFormatted,
  onSuccess,
  onCancel,
  onSubmittingChange,
  paymentDelayMs,
}: PaymentFormProps) {
  const [values, setValues] = useState<PaymentFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<PaymentFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentError, setPaymentError] = useState<PaymentError | null>(null);

  const brand = detectCardBrand(values.cardNumber);
  const cvvMaxLength = brand === 'amex' ? 4 : 3;

  const updateField = (field: PaymentFormField, nextValue: string) => {
    const nextValues: PaymentFormValues = { ...values, [field]: nextValue };

    if (field === 'cardNumber') {
      const nextBrand = detectCardBrand(nextValue);
      const nextCvvMax = nextBrand === 'amex' ? 4 : 3;
      if (nextValues.cvv.length > nextCvvMax) {
        nextValues.cvv = nextValues.cvv.slice(0, nextCvvMax);
      }
    }

    setValues(nextValues);
    if (paymentError) {
      setPaymentError(null);
    }

    if (errors[field]) {
      const nextError = validateField(field, nextValues);
      setErrors((prev) => ({ ...prev, [field]: nextError }));
    }
  };

  const handleBlur = (field: PaymentFormField) => {
    const message = validateField(field, values);
    setErrors((prev) => ({ ...prev, [field]: message }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const validationErrors = validateAllFields(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setPaymentError(null);
    setIsSubmitting(true);
    onSubmittingChange?.(true);

    try {
      const result = await processPayment(
        {
          ...values,
          product,
          quantity,
        },
        paymentDelayMs,
      );

      setValues(INITIAL_VALUES);
      setErrors({});
      setPaymentError(null);
      onSuccess(result);
    } catch (error: unknown) {
      if (isPaymentError(error)) {
        setPaymentError(error);
      } else {
        setPaymentError({
          code: 'NETWORK_ERROR',
          message: 'Error inesperado al procesar el pago. Intenta nuevamente.',
        });
      }
    } finally {
      setIsSubmitting(false);
      onSubmittingChange?.(false);
    }
  };

  return (
    <section className="card payment-card" aria-labelledby="payment-form-heading">
      <div className="payment-header">
        <div className="payment-header-row">
          <h2 id="payment-form-heading" className="section-title">
            Detalles de pago
          </h2>
          {onCancel && (
            <button
              type="button"
              className="cancel-link-button"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancelar
            </button>
          )}
        </div>
        <p className="payment-subtitle">
          Completa los datos de tu tarjeta para confirmar la compra.
        </p>
      </div>

      {paymentError && (
        <div className="payment-alert" role="alert">
          <strong>
            {paymentError.code === 'CARD_DECLINED'
              ? 'Tarjeta rechazada'
              : 'Error de conexión'}
          </strong>
          <p>{paymentError.message}</p>
        </div>
      )}

      <form className="payment-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="cardholder-name" className="field-label">
            Titular de la tarjeta
          </label>
          <input
            id="cardholder-name"
            name="cardholderName"
            type="text"
            autoComplete="cc-name"
            placeholder="María González"
            className="field-input"
            value={values.cardholderName}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.cardholderName)}
            aria-describedby={errors.cardholderName ? 'cardholder-name-error' : undefined}
            onChange={(e) => updateField('cardholderName', e.target.value)}
            onBlur={() => handleBlur('cardholderName')}
          />
          {errors.cardholderName && (
            <p id="cardholder-name-error" className="field-error" role="alert">
              {errors.cardholderName}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="customer-email" className="field-label">
            Correo electrónico
          </label>
          <input
            id="customer-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="maria@empresa.com"
            className="field-input"
            value={values.email}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'customer-email-error' : undefined}
            onChange={(e) => updateField('email', e.target.value)}
            onBlur={() => handleBlur('email')}
          />
          {errors.email && (
            <p id="customer-email-error" className="field-error" role="alert">
              {errors.email}
            </p>
          )}
        </div>

        <div className="form-field">
          <div className="field-label-row">
            <label htmlFor="card-number" className="field-label">
              Número de tarjeta
            </label>
            {brand !== 'unknown' && (
              <span className={`brand-badge brand-badge-${brand}`}>
                {BRAND_LABELS[brand]}
              </span>
            )}
          </div>
          <input
            id="card-number"
            name="cardNumber"
            type="text"
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="4242 4242 4242 4242"
            maxLength={23}
            className="field-input field-input-mono"
            value={values.cardNumber}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.cardNumber)}
            aria-describedby={errors.cardNumber ? 'card-number-error' : undefined}
            onChange={(e) => updateField('cardNumber', formatCardNumber(e.target.value))}
            onBlur={() => handleBlur('cardNumber')}
          />
          {errors.cardNumber && (
            <p id="card-number-error" className="field-error" role="alert">
              {errors.cardNumber}
            </p>
          )}
        </div>

        <div className="form-row-two">
          <div className="form-field">
            <label htmlFor="card-expiry" className="field-label">
              Vencimiento (MM/AA)
            </label>
            <input
              id="card-expiry"
              name="expiry"
              type="text"
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM/AA"
              maxLength={5}
              className="field-input field-input-mono"
              value={values.expiry}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.expiry)}
              aria-describedby={errors.expiry ? 'card-expiry-error' : undefined}
              onChange={(e) =>
                updateField('expiry', formatExpiryInput(e.target.value, values.expiry))
              }
              onBlur={() => handleBlur('expiry')}
            />
            {errors.expiry && (
              <p id="card-expiry-error" className="field-error" role="alert">
                {errors.expiry}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="card-cvv" className="field-label">
              CVV
            </label>
            <input
              id="card-cvv"
              name="cvv"
              type="password"
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder={brand === 'amex' ? '1234' : '123'}
              maxLength={cvvMaxLength}
              className="field-input field-input-mono"
              value={values.cvv}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.cvv)}
              aria-describedby={errors.cvv ? 'card-cvv-error' : undefined}
              onChange={(e) =>
                updateField(
                  'cvv',
                  e.target.value.replace(/\D/g, '').slice(0, cvvMaxLength),
                )
              }
              onBlur={() => handleBlur('cvv')}
            />
            {errors.cvv && (
              <p id="card-cvv-error" className="field-error" role="alert">
                {errors.cvv}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="submit-button"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? 'Procesando pago...' : `Pagar ${totalFormatted}`}
        </button>
      </form>
    </section>
  );
}
