import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';

async function fillPaymentForm(
  user: ReturnType<typeof userEvent.setup>,
  overrides?: Partial<{
    name: string;
    email: string;
    cardNumber: string;
    expiry: string;
    cvv: string;
  }>,
) {
  const name = overrides?.name ?? 'María Núñez';
  const email = overrides?.email ?? 'maria@vaultpay.io';
  const cardNumber = overrides?.cardNumber ?? '4242424242424242';
  const expiry = overrides?.expiry ?? '1229';
  const cvv = overrides?.cvv ?? '123';

  const nameInput = screen.getByLabelText(/titular de la tarjeta/i);
  const emailInput = screen.getByLabelText(/correo electrónico/i);
  const cardInput = screen.getByLabelText(/número de tarjeta/i);
  const expiryInput = screen.getByLabelText(/vencimiento/i);
  const cvvInput = screen.getByLabelText(/cvv/i);

  await user.clear(nameInput);
  await user.type(nameInput, name);
  await user.clear(emailInput);
  await user.type(emailInput, email);
  await user.clear(cardInput);
  await user.type(cardInput, cardNumber);
  await user.clear(expiryInput);
  await user.type(expiryInput, expiry);
  await user.clear(cvvInput);
  await user.type(cvvInput, cvv);
}

describe('VaultPay Checkout integration flow', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('updates exact total when quantity changes', async () => {
    const user = userEvent.setup();
    render(<App paymentDelayMs={10} />);

    expect(screen.getAllByText('$49.99').length).toBeGreaterThan(0);

    const increaseButton = screen.getByRole('button', { name: /aumentar cantidad/i });
    await user.click(increaseButton);
    await user.click(increaseButton);

    expect(screen.getAllByText('$149.97').length).toBeGreaterThan(0);
  });

  it('displays role="alert" messages and aria-invalid="true" on invalid submit', async () => {
    const user = userEvent.setup();
    render(<App paymentDelayMs={10} />);

    await user.click(screen.getByRole('button', { name: /^comprar$/i }));
    await user.click(screen.getByRole('button', { name: /pagar \$49\.99/i }));

    const alerts = screen.getAllByRole('alert');
    expect(alerts.length).toBe(5);

    expect(screen.getByLabelText(/titular de la tarjeta/i)).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.getByLabelText(/correo electrónico/i)).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.getByLabelText(/número de tarjeta/i)).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.getByLabelText(/vencimiento/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/cvv/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows CARD_DECLINED alert for card ending in 0000 and allows retry', async () => {
    const user = userEvent.setup();
    render(<App paymentDelayMs={10} />);

    await user.click(screen.getByRole('button', { name: /^comprar$/i }));
    await fillPaymentForm(user, { cardNumber: '4000000000020000' });
    await user.click(screen.getByRole('button', { name: /pagar \$49\.99/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/pago rechazado por el emisor/i);

    await fillPaymentForm(user, { cardNumber: '4242424242424242' });
    await user.click(screen.getByRole('button', { name: /pagar \$49\.99/i }));

    expect(await screen.findByText(/transacción aprobada/i)).toBeInTheDocument();
  });

  it('shows NETWORK_ERROR alert for card ending in 9999 and allows retry', async () => {
    const user = userEvent.setup();
    render(<App paymentDelayMs={10} />);

    await user.click(screen.getByRole('button', { name: /^comprar$/i }));
    await fillPaymentForm(user, { cardNumber: '4000000000069999' });
    await user.click(screen.getByRole('button', { name: /pagar \$49\.99/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/error de conexión con la pasarela de pago/i);

    await fillPaymentForm(user, { cardNumber: '4242424242424242' });
    await user.click(screen.getByRole('button', { name: /pagar \$49\.99/i }));

    expect(await screen.findByText(/transacción aprobada/i)).toBeInTheDocument();
  });

  it('completes payment, shows loading state, renders receipt, updates stock, clears sensitive state, and never persists PAN/CVV', async () => {
    const user = userEvent.setup();
    render(<App paymentDelayMs={80} />);

    await user.click(screen.getByRole('button', { name: /aumentar cantidad/i }));
    await user.click(screen.getByRole('button', { name: /^comprar$/i }));

    await fillPaymentForm(user, {
      cardNumber: '4242424242424242',
      expiry: '1229',
      cvv: '123',
    });

    const submitButton = screen.getByRole('button', { name: /pagar \$99\.98/i });
    await user.click(submitButton);

    await waitFor(() => {
      const loadingButton = screen.getByRole('button', { name: /procesando pago/i });
      expect(loadingButton).toBeDisabled();
    });

    expect(await screen.findByText(/transacción aprobada/i)).toBeInTheDocument();
    expect(screen.getByText(/^TXN-/)).toBeInTheDocument();
    expect(screen.getByText(/visa •••• 4242/i)).toBeInTheDocument();
    expect(screen.getByText('$99.98')).toBeInTheDocument();

    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);

    await user.click(screen.getByRole('button', { name: /realizar otra compra/i }));
    expect(screen.getByText(/stock disponible: 3/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^comprar$/i }));
    expect(screen.getByLabelText(/número de tarjeta/i)).toHaveValue('');
    expect(screen.getByLabelText(/vencimiento/i)).toHaveValue('');
    expect(screen.getByLabelText(/cvv/i)).toHaveValue('');
  });
});
