import { normalizePhone } from '@/lib/phone';
import { format, parseISO } from 'date-fns';
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind class names safely
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
});

/**
 * Format currency to INR or custom locale/currency
 */
export function formatCurrency(amount: number, currency: string = 'INR', locale: string = 'en-IN'): string {
  if (currency === 'INR' && locale === 'en-IN') return inrFormatter.format(amount);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format date string to readable format
 */
export function formatDate(dateString: string | null | undefined, formatPattern: string = 'dd MMM yyyy'): string {
  if (!dateString) return 'N/A';
  try {
    const parsed = typeof dateString === 'string' ? parseISO(dateString) : dateString;
    return format(parsed, formatPattern);
  } catch {
    return dateString;
  }
}

/**
 * Format budget range for tenants
 */
export function formatBudgetRange(min: number, max: number): string {
  return `${formatCurrency(min)} - ${formatCurrency(max)}`;
}

/**
 * Normalize phone numbers
 */
export function formatPhoneNumber(phone: string): string {
  return normalizePhone(phone);
}
