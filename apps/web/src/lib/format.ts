import type { SupportedLocale } from '@fashion-store/shared';

export function formatVnd(amount: string | number, locale: SupportedLocale): string {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num);
}

export const ORDER_STATUS_BADGE_CLASSES: Record<string, string> = {
  PENDING: 'border-amber-200 bg-amber-50 text-amber-800',
  CONFIRMED: 'border-blue-200 bg-blue-50 text-blue-800',
  SHIPPING: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  COMPLETED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  CANCELLED: 'border-rose-200 bg-rose-50 text-rose-800',
};
