'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertTriangle,
  Boxes,
  DollarSign,
  Package,
  ShoppingCart,
} from 'lucide-react';
import { PERMISSIONS, type SupportedLocale } from '@fashion-store/shared';
import { useAdminUser } from '@/components/admin-user-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { apiClient } from '@/lib/api';
import { formatVnd, ORDER_STATUS_BADGE_CLASSES } from '@/lib/format';

interface DashboardStats {
  overview: {
    activeProducts: number;
    totalVariants: number;
    totalStock: number;
    totalOrders: number;
    completedRevenue: number;
    pipelineRevenue: number;
  };
  statusCounts: Record<string, number>;
  lowStockVariants: {
    id: string;
    productId: string;
    productName: string;
    sku: string;
    colorName: string;
    colorHex: string;
    sizeCode: string;
    stock: number;
  }[];
  recentOrders: {
    id: string;
    orderNumber: string;
    customerName: string;
    status: string;
    totalAmount: string | number;
    createdAt: string;
  }[];
}

const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'SHIPPING',
  'COMPLETED',
  'CANCELLED',
] as const;

export default function AdminDashboardPage() {
  const t = useTranslations('admin.dashboard');
  const tOrders = useTranslations('orders');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const user = useAdminUser();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    apiClient
      .get<DashboardStats>('/orders/admin/stats', locale)
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, [user, locale]);

  if (!user) return null;

  const canManageInventory = user.permissions.includes(
    PERMISSIONS.INVENTORY_UPDATE,
  );
  const canReadOrders = user.permissions.includes(PERMISSIONS.ORDER_READ);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('welcome', { name: user.fullName })}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{t('phase1Summary')}</p>
        </div>
        <Badge variant="outline" className="text-xs">
          {t('roleLabel')}: {user.roleCode}
        </Badge>
      </div>

      {/* KPI Cards */}
      {loading || !stats ? (
        <p className="py-8 text-sm text-slate-500">{tCommon('loading')}</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>{t('completedRevenue')}</CardDescription>
                <DollarSign className="h-4 w-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">
                  {formatVnd(stats.overview.completedRevenue, locale)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {t('pipelineRevenue')}:{' '}
                  {formatVnd(stats.overview.pipelineRevenue, locale)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>{t('totalOrders')}</CardDescription>
                <ShoppingCart className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">
                  {stats.overview.totalOrders}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {tOrders('status.PENDING')}:{' '}
                  {stats.statusCounts.PENDING ?? 0}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>{t('activeProducts')}</CardDescription>
                <Package className="h-4 w-4 text-slate-700" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">
                  {stats.overview.activeProducts}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {stats.overview.totalVariants} SKU
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>{t('totalStock')}</CardDescription>
                <Boxes className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">
                  {stats.overview.totalStock}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {t('lowStockTitle')}: {stats.lowStockVariants.length}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Order Status Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('ordersByStatus')}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {ORDER_STATUSES.map((st) => (
                <div
                  key={st}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3"
                >
                  <span
                    className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${ORDER_STATUS_BADGE_CLASSES[st]}`}
                  >
                    {tOrders(`status.${st}`)}
                  </span>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {stats.statusCounts[st] ?? 0}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Low Stock Alerts */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <CardTitle className="text-base">
                    {t('lowStockTitle')}
                  </CardTitle>
                </div>
                {canManageInventory && (
                  <Link href={`/${locale}/admin/inventory`}>
                    <Button variant="outline" size="sm">
                      {t('manageInventory')}
                    </Button>
                  </Link>
                )}
              </CardHeader>
              <CardContent>
                {stats.lowStockVariants.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    {t('lowStockEmpty')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {stats.lowStockVariants.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between py-2.5 text-sm"
                      >
                        <div>
                          <p className="font-medium text-slate-900">
                            {v.productName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {v.colorName} · {v.sizeCode} · {v.sku}
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className={
                            v.stock === 0
                              ? 'border-rose-200 bg-rose-50 text-rose-700'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }
                        >
                          {t('stockLeft', { count: v.stock })}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Orders */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">
                  {t('recentOrdersTitle')}
                </CardTitle>
                {canReadOrders && (
                  <Link href={`/${locale}/admin/orders`}>
                    <Button variant="outline" size="sm">
                      {t('viewAllOrders')}
                    </Button>
                  </Link>
                )}
              </CardHeader>
              <CardContent>
                {stats.recentOrders.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    {t('recentOrdersEmpty')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {stats.recentOrders.map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between py-2.5 text-sm"
                      >
                        <div>
                          <p className="font-mono text-xs font-semibold text-slate-900">
                            {o.orderNumber}
                          </p>
                          <p className="text-xs text-slate-500">
                            {o.customerName}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-slate-900">
                            {formatVnd(o.totalAmount, locale)}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                              ORDER_STATUS_BADGE_CLASSES[o.status] ??
                              'border-slate-200 bg-slate-50 text-slate-700'
                            }`}
                          >
                            {tOrders(`status.${o.status}`)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
