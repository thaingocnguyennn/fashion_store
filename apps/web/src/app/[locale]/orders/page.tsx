'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, Package } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { CartButton } from '@/components/cart-button';
import { LanguageSwitcher } from '@/components/language-switcher';
import { ApiError, apiClient } from '@/lib/api';
import { formatVnd, ORDER_STATUS_BADGE_CLASSES } from '@/lib/format';

interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  colorName: string;
  colorHex: string;
  sizeCode: string;
  imageUrl: string | null;
  unitPrice: string | number;
  quantity: number;
  subtotal: string | number;
}

interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  paymentMethod: string;
  status: string;
  totalAmount: string | number;
  createdAt: string;
  items: OrderItem[];
}

export default function MyOrdersPage() {
  const t = useTranslations('orders');
  const tStore = useTranslations('storefront');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<OrderRecord[]>('/orders/my', locale)
      .then(setOrders)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          router.replace(`/${locale}/login`);
          return;
        }
        setOrders([]);
      })
      .finally(() => setLoading(false));
  }, [locale, router]);

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm(t('confirmCancel'))) return;
    setCancellingId(orderId);
    setError(null);
    setFeedback(null);
    try {
      const updated = await apiClient.patch<OrderRecord>(
        `/orders/my/${orderId}/cancel`,
        undefined,
        locale,
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o)),
      );
      setFeedback(t('cancelledSuccess'));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : locale === 'vi'
            ? 'Không thể hủy đơn hàng.'
            : 'Failed to cancel order.',
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#0E0E0E]">
      <header className="sticky top-0 z-40 border-b border-[#E4E0D8] bg-[#F7F5F0]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
          <Link
            href={`/${locale}`}
            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] hover:opacity-70"
          >
            <ArrowLeft className="h-4 w-4" />
            {tStore('backToCollection')}
          </Link>
          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            <CartButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-8">
        <div className="mb-8 border-b border-[#E4E0D8] pb-6">
          <h1 className="font-editorial text-4xl font-normal">{t('title')}</h1>
          <p className="mt-1 text-sm text-[#5C5852]">{t('subtitle')}</p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}
        {feedback && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {feedback}
          </div>
        )}

        {loading ? (
          <p className="py-12 text-center text-sm text-[#6F6C65]">
            {tCommon('loading')}
          </p>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-[#E4E0D8] bg-white/75 p-12 text-center">
            <Package className="mx-auto h-10 w-10 text-[#C5C0B6]" />
            <p className="mt-3 text-sm text-[#5C5852]">{t('empty')}</p>
            <Link
              href={`/${locale}`}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-[#0E0E0E] px-6 text-xs font-medium uppercase tracking-[0.16em] text-[#F7F5F0]"
            >
              {tStore('exploreCollection')}
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div
                key={order.id}
                className="overflow-hidden rounded-2xl border border-[#E4E0D8] bg-white/80"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E0D8] bg-[#EFECE5]/60 px-6 py-4">
                  <div className="flex flex-wrap items-center gap-6 text-xs">
                    <div>
                      <span className="block font-mono-tech uppercase text-[#6F6C65]">
                        {t('orderCode')}
                      </span>
                      <span className="font-mono-tech font-semibold text-[#0E0E0E]">
                        {order.orderNumber}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono-tech uppercase text-[#6F6C65]">
                        {t('placedOn')}
                      </span>
                      <span>
                        {new Date(order.createdAt).toLocaleString(
                          locale === 'vi' ? 'vi-VN' : 'en-US',
                        )}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono-tech uppercase text-[#6F6C65]">
                        {t('total')}
                      </span>
                      <span className="font-semibold">
                        {formatVnd(order.totalAmount, locale)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        ORDER_STATUS_BADGE_CLASSES[order.status] ??
                        'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {t(`status.${order.status}`)}
                    </span>
                    {order.status === 'PENDING' && (
                      <button
                        type="button"
                        disabled={cancellingId === order.id}
                        onClick={() => handleCancelOrder(order.id)}
                        className="rounded-full border border-rose-300 bg-white px-3 py-1 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50"
                      >
                        {cancellingId === order.id
                          ? t('cancelling')
                          : t('cancelOrder')}
                      </button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-[#E4E0D8] px-6">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-4 py-4">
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
                      <div className="flex-1">
                        <Link
                          href={`/${locale}/products/${item.productId}`}
                          className="font-editorial text-lg font-medium hover:underline"
                        >
                          {item.productName}
                        </Link>
                        <p className="text-xs text-[#6F6C65]">
                          {item.colorName} · {item.sizeCode} · {item.sku} ×{' '}
                          {item.quantity}
                        </p>
                      </div>
                      <p className="text-sm font-medium">
                        {formatVnd(item.subtotal, locale)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#E4E0D8] bg-[#F7F5F0]/60 px-6 py-3 text-xs text-[#5C5852]">
                  <span className="font-medium text-[#0E0E0E]">
                    {t('shippingTo')}:
                  </span>{' '}
                  {order.customerName} ({order.customerPhone}) —{' '}
                  {order.shippingAddress}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
