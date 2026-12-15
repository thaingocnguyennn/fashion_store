'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Plus, Trash2 } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ApiError, apiClient } from '@/lib/api';

interface ProductListItem {
  id: string;
  code: string;
  basePrice: string;
  status: string;
  localizedName: string;
  totalStock: number;
  variants: { id: string }[];
}

export default function ProductsListPage() {
  const t = useTranslations('admin.products');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [items, setItems] = useState<ProductListItem[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    try {
      const query = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await apiClient.get<{ items: ProductListItem[] }>(
        `/products${query}`,
        locale,
      );
      setItems(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load products');
    }
  }, [locale, search]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await apiClient.delete(`/products/${id}`, locale);
      loadProducts();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
          <p className="text-sm text-neutral-500">{t('subtitle')}</p>
        </div>
        <Link href={`/${locale}/admin/products/new`}>
          <Button>
            <Plus className="h-4 w-4" />
            {t('addProduct')}
          </Button>
        </Link>
      </div>

      <div className="max-w-sm">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tCommon('search')}
        />
      </div>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500">
                  <th className="py-2 pr-4">{t('code')}</th>
                  <th className="py-2 pr-4">{t('name')}</th>
                  <th className="py-2 pr-4">{t('basePrice')}</th>
                  <th className="py-2 pr-4">{t('variantsCount')}</th>
                  <th className="py-2 pr-4">{t('totalStock')}</th>
                  <th className="py-2 pr-4">{tCommon('status')}</th>
                  <th className="py-2">{tCommon('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 font-mono text-xs">{item.code}</td>
                    <td className="py-3 pr-4 font-medium">
                      {item.localizedName}
                    </td>
                    <td className="py-3 pr-4">{item.basePrice}</td>
                    <td className="py-3 pr-4">{item.variants.length}</td>
                    <td className="py-3 pr-4">{item.totalStock}</td>
                    <td className="py-3 pr-4">
                      <Badge variant="outline">{item.status}</Badge>
                    </td>
                    <td className="flex items-center gap-2 py-3">
                      <Link href={`/${locale}/admin/products/${item.id}`}>
                        <Button variant="outline" size="sm">
                          {tCommon('edit')}
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
