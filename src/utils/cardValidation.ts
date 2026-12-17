export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'unknown';

const MAX_CARD_DIGITS = 19;
const MIN_LUHN_DIGITS = 13;
const MIN_CARDHOLDER_LENGTH = 3;
const MAX_EMAIL_LENGTH = 254;

const EXPIRY_REGEX = /^(0[1-9]|1[0-2])\/(\d{2})$/;
const CARDHOLDER_REGEX = /^[\p{L} ]+$/u;
const EMAIL_LOCAL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const EMAIL_DOMAIN_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

function stripNonDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function detectCardBrand(cardNumber: string): CardBrand {
  const digits = stripNonDigits(cardNumber);

  if (digits.length === 0) {
    return 'unknown';
  }

  if (digits.startsWith('4')) {
    return 'visa';
  }

  if (/^3[47]/.test(digits)) {
    return 'amex';
  }

  if (/^5[1-5]/.test(digits)) {
    return 'mastercard';
  }

  if (digits.length >= 4) {
    const prefix4 = Number(digits.slice(0, 4));
    if (prefix4 >= 2221 && prefix4 <= 2720) {
      return 'mastercard';
    }
  }

  return 'unknown';
}

export function isValidLuhn(digits: string): boolean {
  const cleaned = digits.replace(/[\s-]/g, '');

  if (
    cleaned.length < MIN_LUHN_DIGITS ||
    cleaned.length > MAX_CARD_DIGITS ||
    !/^\d+$/.test(cleaned)
  ) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = cleaned.length - 1; i >= 0; i -= 1) {
    const char = cleaned[i];
    if (char === undefined) {
      return false;
    }

    let digit = Number(char);

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

export function formatCardNumber(value: string): string {
  const digits = stripNonDigits(value).slice(0, MAX_CARD_DIGITS);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function validateExpiry(mmYy: string, now: Date = new Date()): boolean {
  if (Number.isNaN(now.getTime())) {
    return false;
  }

  const match = EXPIRY_REGEX.exec(mmYy.trim());
  if (!match) {
    return false;
  }

  const monthStr = match[1];
  const yearStr = match[2];
  if (monthStr === undefined || yearStr === undefined) {
    return false;
  }

  const month = Number(monthStr);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const century = Math.floor(currentYear / 100) * 100;
  const expiryYear = century + Number(yearStr);

  return expiryYear > currentYear || (expiryYear === currentYear && month >= currentMonth);
}

export function validateCvv(cvv: string, brand: CardBrand): boolean {
  const expectedLength = brand === 'amex' ? 4 : 3;
  return /^\d+$/.test(cvv) && cvv.length === expectedLength;
}

export function validateCardholderName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length >= MIN_CARDHOLDER_LENGTH && CARDHOLDER_REGEX.test(trimmed);
}

export function validateEmail(email: string): boolean {
  const trimmed = email.trim();

  if (trimmed.length === 0 || trimmed.length > MAX_EMAIL_LENGTH) {
    return false;
  }

  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0 || atIndex !== trimmed.lastIndexOf('@')) {
    return false;
  }

  const localPart = trimmed.slice(0, atIndex);
  const domainPart = trimmed.slice(atIndex + 1);

  if (
    localPart.length > 64 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    !EMAIL_LOCAL_REGEX.test(localPart)
  ) {
    return false;
  }

  return EMAIL_DOMAIN_REGEX.test(domainPart);
}

export function extractLast4(cardNumber: string): string {
  return stripNonDigits(cardNumber).slice(-4);
}
