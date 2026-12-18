'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Eye, Search, X } from 'lucide-react';
import { PERMISSIONS, type SupportedLocale } from '@fashion-store/shared';
import { useAdminUser } from '@/components/admin-user-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ApiError, apiClient } from '@/lib/api';
import { formatVnd, ORDER_STATUS_BADGE_CLASSES } from '@/lib/format';

const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'SHIPPING',
  'COMPLETED',
  'CANCELLED',
] as const;

type OrderStatusType = (typeof ORDER_STATUSES)[number];

interface AdminOrderItem {
  id: string;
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

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  shippingAddress: string;
  note: string | null;
  paymentMethod: string;
  status: OrderStatusType;
  totalAmount: string | number;
  createdAt: string;
  items: AdminOrderItem[];
}

export default function AdminOrdersPage() {
  const t = useTranslations('admin.orders');
  const tOrders = useTranslations('orders');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const currentUser = useAdminUser();

  const canManage =
    currentUser?.permissions.includes(PERMISSIONS.ORDER_MANAGE) ?? false;

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatusType>('PENDING');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (debouncedSearch) params.set('search', debouncedSearch);
      const q = params.toString();
      const res = await apiClient.get<{ items: AdminOrder[] }>(
        `/orders/admin${q ? `?${q}` : ''}`,
        locale,
      );
      setOrders(res.items);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [locale, statusFilter, debouncedSearch]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openDetail = (order: AdminOrder) => {
    setSelectedOrder(order);
    setNextStatus(order.status);
    setError(null);
    setFeedback(null);
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder) return;
    setUpdatingStatus(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await apiClient.patch<AdminOrder>(
        `/orders/admin/${selectedOrder.id}/status`,
        { status: nextStatus },
        locale,
      );
      setSelectedOrder(updated);
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o)),
      );
      setFeedback(t('statusUpdated'));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : locale === 'vi'
            ? 'Không thể cập nhật trạng thái đơn hàng.'
            : 'Failed to update order status.',
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('title')}</h1>
        <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={statusFilter === '' ? 'default' : 'outline'}
              onClick={() => setStatusFilter('')}
            >
              {t('allStatuses')}
            </Button>
            {ORDER_STATUSES.map((st) => (
              <Button
                key={st}
                size="sm"
                variant={statusFilter === st ? 'default' : 'outline'}
                onClick={() => setStatusFilter(st)}
              >
                {tOrders(`status.${st}`)}
              </Button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="pl-9"
            />
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p className="py-10 text-center text-sm text-slate-500">
              {tCommon('loading')}
            </p>
          ) : orders.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              {t('empty')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4">{t('stt')}</th>
                    <th className="py-3 pr-4">{t('orderNumber')}</th>
                    <th className="py-3 pr-4">{t('customer')}</th>
                    <th className="py-3 pr-4">{t('itemsCount')}</th>
                    <th className="py-3 pr-4">{t('totalAmount')}</th>
                    <th className="py-3 pr-4">{tCommon('status')}</th>
                    <th className="py-3 pr-4">{t('createdAt')}</th>
                    <th className="py-3 text-right">{tCommon('actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((order, idx) => {
                    const totalQty = order.items.reduce(
                      (sum, i) => sum + i.quantity,
                      0,
                    );
                    return (
                      <tr key={order.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 text-slate-500">{idx + 1}</td>
                        <td className="py-3 pr-4 font-mono text-xs font-semibold text-slate-900">
                          {order.orderNumber}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-medium text-slate-900">
                            {order.customerName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {order.customerPhone}
                          </div>
                        </td>
                        <td className="py-3 pr-4">{totalQty}</td>
                        <td className="py-3 pr-4 font-semibold text-slate-900">
                          {formatVnd(order.totalAmount, locale)}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              ORDER_STATUS_BADGE_CLASSES[order.status] ??
                              'border-slate-200 bg-slate-50 text-slate-700'
                            }`}
                          >
                            {tOrders(`status.${order.status}`)}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-500">
                          {new Date(order.createdAt).toLocaleString(
                            locale === 'vi' ? 'vi-VN' : 'en-US',
                          )}
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openDetail(order)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-white">
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-200">
              <div>
                <CardTitle className="text-lg">
                  {t('orderDetail')} · {selectedOrder.orderNumber}
                </CardTitle>
                <p className="mt-0.5 text-xs text-slate-500">
                  {new Date(selectedOrder.createdAt).toLocaleString(
                    locale === 'vi' ? 'vi-VN' : 'en-US',
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>

            <CardContent className="space-y-6 pt-5">
              {error && (
                <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {error}
                </div>
              )}
              {feedback && (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                  {feedback}
                </div>
              )}

              {/* Shipping Info */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t('shippingInfo')}
                </p>
                <p className="font-medium text-slate-900">
                  {selectedOrder.customerName} · {selectedOrder.customerPhone}
                </p>
                {selectedOrder.customerEmail && (
                  <p className="text-xs text-slate-600">
                    {selectedOrder.customerEmail}
                  </p>
                )}
                <p className="mt-1 text-slate-700">
                  {selectedOrder.shippingAddress}
                </p>
                {selectedOrder.note && (
                  <p className="mt-1 text-xs italic text-slate-500">
                    Note: {selectedOrder.note}
                  </p>
                )}
              </div>

              {/* Items */}
              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
                {selectedOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 p-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-10 shrink-0 overflow-hidden rounded bg-slate-100">
                        {item.imageUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.imageUrl}
                            alt={item.productName}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">
                          {item.productName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.colorName} · {item.sizeCode} · {item.sku} ×{' '}
                          {item.quantity}
                        </p>
                      </div>
                    </div>
                    <p className="font-medium text-slate-900">
                      {formatVnd(item.subtotal, locale)}
                    </p>
                  </div>
                ))}
                <div className="flex items-center justify-between bg-slate-50 p-3 font-semibold">
                  <span>{t('totalAmount')}</span>
                  <span>{formatVnd(selectedOrder.totalAmount, locale)}</span>
                </div>
              </div>

              {/* Status Update */}
              {canManage &&
                selectedOrder.status !== 'COMPLETED' &&
                selectedOrder.status !== 'CANCELLED' && (
                  <div className="space-y-2 border-t border-slate-200 pt-4">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                      {t('updateStatus')}
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <select
                        value={nextStatus}
                        onChange={(e) =>
                          setNextStatus(e.target.value as OrderStatusType)
                        }
                        className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {tOrders(`status.${st}`)}
                          </option>
                        ))}
                      </select>
                      <Button
                        size="sm"
                        disabled={
                          updatingStatus || nextStatus === selectedOrder.status
                        }
                        onClick={handleUpdateStatus}
                      >
                        {updatingStatus ? tCommon('saving') : tCommon('save')}
                      </Button>
                    </div>
                    <p className="text-xs text-slate-500">
                      {t('cancelStockHint')}
                    </p>
                  </div>
                )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
