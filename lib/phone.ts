import { parsePhoneNumberFromString } from 'libphonenumber-js/min';

export function normalizePhone(value: string): string {
  const trimmed = value.trim();
  const number = parsePhoneNumberFromString(trimmed, { defaultCountry: 'IN', extract: false });
  return number?.isPossible() ? number.number : trimmed;
}

export function phoneLinkDigits(value: string): string {
  return normalizePhone(value).replace(/\D/g, '');
}
