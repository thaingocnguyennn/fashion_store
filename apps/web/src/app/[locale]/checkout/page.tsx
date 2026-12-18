'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, CheckCircle2, Truck } from 'lucide-react';
import { EMAIL_REGEX, PHONE_REGEX, type SupportedLocale } from '@fashion-store/shared';
import { useCart } from '@/components/cart-context';
import { LanguageSwitcher } from '@/components/language-switcher';
import { ApiError, apiClient } from '@/lib/api';
import { formatVnd } from '@/lib/format';

interface OrderItemSummary {
  id: string;
  productName: string;
  colorName: string;
  colorHex: string;
  sizeCode: string;
  unitPrice: string | number;
  quantity: number;
  subtotal: string | number;
  imageUrl: string | null;
}

interface CreatedOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  totalAmount: string | number;
  items: OrderItemSummary[];
}

export default function CheckoutPage() {
  const t = useTranslations('checkout');
  const tStore = useTranslations('storefront');
  const tAuth = useTranslations('auth');
  const locale = useLocale() as SupportedLocale;
  const { items, subtotal, clearCart } = useCart();

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);

  useEffect(() => {
    apiClient
      .get<{ fullName: string; email: string; phone: string | null }>(
        '/auth/profile',
        locale,
      )
      .then((profile) => {
        setIsLoggedIn(true);
        setCustomerName((prev) => prev || profile.fullName || '');
        setCustomerPhone((prev) => prev || profile.phone || '');
        setCustomerEmail((prev) => prev || profile.email || '');
      })
      .catch(() => {
        setIsLoggedIn(false);
      });
  }, [locale]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError(t('emptyCart'));
      return;
    }

    if (!customerName.trim()) {
      setError(tAuth('validationFullName'));
      return;
    }
    if (!customerPhone.trim()) {
      setError(tAuth('validationPhoneRequired'));
      return;
    }
    if (!PHONE_REGEX.test(customerPhone.trim())) {
      setError(tAuth('validationPhoneInvalid'));
      return;
    }
    if (customerEmail.trim() && !EMAIL_REGEX.test(customerEmail.trim())) {
      setError(tAuth('validationEmail'));
      return;
    }
    if (!shippingAddress.trim()) {
      setError(
        locale === 'vi'
          ? 'Vui lòng nhập địa chỉ giao hàng.'
          : 'Shipping address is required.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const order = await apiClient.post<CreatedOrder>(
        '/orders',
        {
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim() || undefined,
          shippingAddress: shippingAddress.trim(),
          note: note.trim() || undefined,
          items: items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        },
        locale,
      );
      clearCart();
      setCreatedOrder(order);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(tAuth('connectionError'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] text-[#0E0E0E]">
        <header className="border-b border-[#E4E0D8] bg-[#F7F5F0]/85">
          <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-8">
            <Link
              href={`/${locale}`}
              className="font-mono-tech text-xs font-medium tracking-[0.22em] uppercase"
            >
              {tStore('brandName')}
            </Link>
            <LanguageSwitcher />
          </div>
        </header>

        <main className="mx-auto max-w-2xl px-4 py-16 sm:px-8">
          <div className="rounded-2xl border border-[#E4E0D8] bg-white/80 p-8 text-center shadow-xs">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="font-editorial mt-4 text-3xl font-normal">
              {t('successTitle')}
            </h1>
            <p className="mt-2 text-sm text-[#5C5852]">{t('successDesc')}</p>

            <div className="mt-6 rounded-xl border border-[#E4E0D8] bg-[#F7F5F0] p-4">
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#6F6C65]">
                {t('orderCode')}
              </p>
              <p className="mt-1 font-mono-tech text-xl font-semibold text-[#0E0E0E]">
                {createdOrder.orderNumber}
              </p>
            </div>

            <div className="mt-6 space-y-2 border-t border-[#E4E0D8] pt-5 text-left text-sm">
              {createdOrder.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-4">
                  <span className="text-[#4A463F]">
                    {item.productName} ({item.colorName} · {item.sizeCode}) ×{' '}
                    {item.quantity}
                  </span>
                  <span className="font-medium">
                    {formatVnd(item.subtotal, locale)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between border-t border-[#E4E0D8] pt-3 text-base font-semibold">
                <span>{t('total')}</span>
                <span>{formatVnd(createdOrder.totalAmount, locale)}</span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {isLoggedIn && (
                <Link
                  href={`/${locale}/orders`}
                  className="inline-flex h-11 items-center justify-center rounded-full bg-[#0E0E0E] px-6 text-xs font-medium uppercase tracking-[0.16em] text-[#F7F5F0] hover:bg-[#2A2A2A]"
                >
                  {t('viewMyOrders')}
                </Link>
              )}
              <Link
                href={`/${locale}`}
                className="inline-flex h-11 items-center justify-center rounded-full border border-[#0E0E0E] px-6 text-xs font-medium uppercase tracking-[0.16em] text-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-[#F7F5F0]"
              >
                {t('backToStore')}
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#0E0E0E]">
      <header className="sticky top-0 z-40 border-b border-[#E4E0D8] bg-[#F7F5F0]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Link
            href={`/${locale}`}
            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] hover:opacity-70"
          >
            <ArrowLeft className="h-4 w-4" />
            {tStore('backToCollection')}
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-8">
        <div className="mb-10 border-b border-[#E4E0D8] pb-6">
          <h1 className="font-editorial text-4xl font-normal">{t('title')}</h1>
          <p className="mt-1 text-sm text-[#5C5852]">{t('subtitle')}</p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-[#E4E0D8] bg-white/70 p-12 text-center">
            <p className="text-sm text-[#5C5852]">{t('emptyCart')}</p>
            <Link
              href={`/${locale}`}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-[#0E0E0E] px-6 text-xs font-medium uppercase tracking-[0.16em] text-[#F7F5F0]"
            >
              {t('backToStore')}
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid gap-10 lg:grid-cols-12"
          >
            {/* Left: Shipping & Payment */}
            <div className="space-y-8 lg:col-span-7">
              <div className="space-y-5 rounded-2xl border border-[#E4E0D8] bg-white/75 p-6 sm:p-8">
                <h2 className="font-editorial text-2xl font-normal">
                  {t('shippingDetails')}
                </h2>

                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {error}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#5C5852]">
                      {t('fullName')} *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#D8D3C8] bg-white px-3 text-sm focus:border-[#0E0E0E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#5C5852]">
                      {t('phone')} *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#D8D3C8] bg-white px-3 text-sm focus:border-[#0E0E0E] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#5C5852]">
                    {t('email')}
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#D8D3C8] bg-white px-3 text-sm focus:border-[#0E0E0E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#5C5852]">
                    {t('address')} *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder={t('addressPlaceholder')}
                    className="w-full rounded-lg border border-[#D8D3C8] bg-white p-3 text-sm focus:border-[#0E0E0E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#5C5852]">
                    {t('note')}
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t('notePlaceholder')}
                    className="h-10 w-full rounded-lg border border-[#D8D3C8] bg-white px-3 text-sm focus:border-[#0E0E0E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-[#E4E0D8] bg-white/75 p-6 sm:p-8">
                <h2 className="font-editorial text-2xl font-normal">
                  {t('paymentMethod')}
                </h2>
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#0E0E0E] bg-[#F7F5F0] p-4">
                  <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#0E0E0E]" />
                  <div>
                    <p className="text-sm font-semibold">{t('codTitle')}</p>
                    <p className="mt-0.5 text-xs text-[#5C5852]">
                      {t('codDesc')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Summary */}
            <div className="lg:col-span-5">
              <div className="sticky top-24 rounded-2xl border border-[#E4E0D8] bg-white/80 p-6 sm:p-8">
                <h2 className="font-editorial text-2xl font-normal">
                  {t('orderSummary')}
                </h2>

                <ul className="mt-5 divide-y divide-[#E4E0D8]">
                  {items.map((item) => (
                    <li key={item.variantId} className="flex gap-3 py-3.5">
                      <div className="h-16 w-14 shrink-0 overflow-hidden rounded-md border border-[#E4E0D8] bg-[#EFECE5]">
                        {item.imageUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.imageUrl}
                            alt={item.productName}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="flex flex-1 justify-between gap-2 text-sm">
                        <div>
                          <p className="font-medium">{item.productName}</p>
                          <p className="text-xs text-[#6F6C65]">
                            {item.colorName} · {item.sizeCode} × {item.quantity}
                          </p>
                        </div>
                        <p className="font-medium">
                          {formatVnd(item.unitPrice * item.quantity, locale)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 space-y-2 border-t border-[#E4E0D8] pt-4">
                  <div className="flex justify-between text-base font-semibold">
                    <span>{t('total')}</span>
                    <span>{formatVnd(subtotal, locale)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-[#0E0E0E] text-xs font-medium uppercase tracking-[0.18em] text-[#F7F5F0] transition-colors hover:bg-[#2A2A2A] disabled:opacity-50"
                >
                  {submitting ? t('placingOrder') : t('placeOrder')}
                </button>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
