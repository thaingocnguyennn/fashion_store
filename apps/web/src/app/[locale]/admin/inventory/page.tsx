'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ApiError, apiClient } from '@/lib/api';

interface VariantInventoryItem {
  id: string;
  sku: string;
  stock: number;
  price: string;
  productCode: string;
  productName: string;
  colorName: string;
  colorHex: string;
  sizeCode: string;
}

export default function InventoryPage() {
  const t = useTranslations('admin.inventory');
  const tProducts = useTranslations('admin.products');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [items, setItems] = useState<VariantInventoryItem[]>([]);
  const [draftStocks, setDraftStocks] = useState<Record<string, number>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadVariants = useCallback(async () => {
    try {
      const query = search ? `?search=${encodeURIComponent(search)}` : '';
      const data = await apiClient.get<VariantInventoryItem[]>(
        `/products/variants/list${query}`,
        locale,
      );
      setItems(data);
      const map: Record<string, number> = {};
      for (const v of data) {
        map[v.id] = v.stock;
      }
      setDraftStocks(map);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load variants');
    }
  }, [locale, search]);

  useEffect(() => {
    loadVariants();
  }, [loadVariants]);

  const handleSaveStock = async (variantId: string) => {
    setError(null);
    setSavingId(variantId);
    setSavedId(null);

    try {
      const nextStock = Number(draftStocks[variantId] ?? 0);
      await apiClient.patch(
        `/products/variants/${variantId}/stock`,
        { stock: nextStock },
        locale,
      );
      setItems((prev) =>
        prev.map((item) =>
          item.id === variantId ? { ...item, stock: nextStock } : item,
        ),
      );
      setSavedId(variantId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update stock');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
        <p className="text-sm text-neutral-500">{t('subtitle')}</p>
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
                  <th className="py-2 pr-4">{tProducts('sku')}</th>
                  <th className="py-2 pr-4">{tProducts('name')}</th>
                  <th className="py-2 pr-4">{tProducts('color')}</th>
                  <th className="py-2 pr-4">{tProducts('size')}</th>
                  <th className="py-2 pr-4">{tProducts('stock')}</th>
                  <th className="py-2">{tCommon('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {items.map((item) => {
                  const draft = draftStocks[item.id] ?? item.stock;
                  const isDirty = draft !== item.stock;

                  return (
                    <tr key={item.id}>
                      <td className="py-3 pr-4 font-mono text-xs">{item.sku}</td>
                      <td className="py-3 pr-4 font-medium">
                        {item.productName}{' '}
                        <span className="text-xs text-neutral-400">
                          ({item.productCode})
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-neutral-300"
                            style={{ backgroundColor: item.colorHex }}
                          />
                          {item.colorName}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-medium">{item.sizeCode}</td>
                      <td className="py-3 pr-4">
                        <Input
                          type="number"
                          min="0"
                          value={draft}
                          onChange={(e) =>
                            setDraftStocks((prev) => ({
                              ...prev,
                              [item.id]: Number(e.target.value) || 0,
                            }))
                          }
                          className="h-8 w-24"
                        />
                      </td>
                      <td className="py-3">
                        <Button
                          size="sm"
                          variant={isDirty ? 'default' : 'outline'}
                          disabled={savingId === item.id || !isDirty}
                          onClick={() => handleSaveStock(item.id)}
                        >
                          {savedId === item.id && !isDirty ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : null}
                          {savingId === item.id
                            ? tCommon('saving')
                            : tCommon('save')}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
