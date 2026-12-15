'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Trash2 } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, apiClient } from '@/lib/api';

interface CategoryItem {
  id: string;
  sortOrder: number;
  localizedName: string;
  translations: { locale: 'vi' | 'en'; name: string; slug: string }[];
}

interface ColorItem {
  id: string;
  code: string;
  hexCode: string;
  localizedName: string;
  translations: { locale: 'vi' | 'en'; name: string }[];
}

interface SizeItem {
  id: string;
  code: string;
  sortOrder: number;
}

export default function MasterDataPage() {
  const t = useTranslations('admin.masterData');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [tab, setTab] = useState<'categories' | 'colors' | 'sizes'>('categories');
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [colors, setColors] = useState<ColorItem[]>([]);
  const [sizes, setSizes] = useState<SizeItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Category form
  const [catViName, setCatViName] = useState('');
  const [catViSlug, setCatViSlug] = useState('');
  const [catEnName, setCatEnName] = useState('');
  const [catEnSlug, setCatEnSlug] = useState('');

  // Color form
  const [colorCode, setColorCode] = useState('');
  const [colorHex, setColorHex] = useState('#111111');
  const [colorVi, setColorVi] = useState('');
  const [colorEn, setColorEn] = useState('');

  // Size form
  const [sizeCode, setSizeCode] = useState('');
  const [sizeOrder, setSizeOrder] = useState('0');

  const loadAll = useCallback(async () => {
    try {
      const [cats, cols, szs] = await Promise.all([
        apiClient.get<CategoryItem[]>('/master-data/categories', locale),
        apiClient.get<ColorItem[]>('/master-data/colors', locale),
        apiClient.get<SizeItem[]>('/master-data/sizes', locale),
      ]);
      setCategories(cats);
      setColors(cols);
      setSizes(szs);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load data');
    }
  }, [locale]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiClient.post(
        '/master-data/categories',
        {
          translations: [
            { locale: 'vi', name: catViName, slug: catViSlug },
            { locale: 'en', name: catEnName, slug: catEnSlug },
          ],
        },
        locale,
      );
      setCatViName('');
      setCatViSlug('');
      setCatEnName('');
      setCatEnSlug('');
      loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create category');
    }
  };

  const handleCreateColor = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiClient.post(
        '/master-data/colors',
        {
          code: colorCode,
          hexCode: colorHex,
          translations: [
            { locale: 'vi', name: colorVi },
            { locale: 'en', name: colorEn },
          ],
        },
        locale,
      );
      setColorCode('');
      setColorVi('');
      setColorEn('');
      loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create color');
    }
  };

  const handleCreateSize = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiClient.post(
        '/master-data/sizes',
        { code: sizeCode, sortOrder: Number(sizeOrder) || 0 },
        locale,
      );
      setSizeCode('');
      setSizeOrder('0');
      loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create size');
    }
  };

  const handleDelete = async (path: string) => {
    setError(null);
    try {
      await apiClient.delete(path, locale);
      loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
        <p className="text-sm text-neutral-500">{t('subtitle')}</p>
      </div>

      <div className="flex gap-2">
        {(['categories', 'colors', 'sizes'] as const).map((key) => (
          <Button
            key={key}
            variant={tab === key ? 'default' : 'outline'}
            onClick={() => setTab(key)}
          >
            {t(key)}
          </Button>
        ))}
      </div>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {tab === 'categories' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>{tCommon('create')}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateCategory} className="space-y-3">
                <div className="space-y-1">
                  <Label>{t('nameVi')}</Label>
                  <Input
                    value={catViName}
                    onChange={(e) => setCatViName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('slugVi')}</Label>
                  <Input
                    value={catViSlug}
                    onChange={(e) => setCatViSlug(e.target.value)}
                    placeholder="ao-thun"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('nameEn')}</Label>
                  <Input
                    value={catEnName}
                    onChange={(e) => setCatEnName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('slugEn')}</Label>
                  <Input
                    value={catEnSlug}
                    onChange={(e) => setCatEnSlug(e.target.value)}
                    placeholder="t-shirts"
                    required
                  />
                </div>
                <Button type="submit" className="w-full">
                  {tCommon('create')}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>{t('categories')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-neutral-200">
                {categories.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between py-3"
                  >
                    <div>
                      <p className="font-medium text-neutral-900">
                        {c.localizedName}
                      </p>
                      <div className="mt-1 flex gap-2 text-xs text-neutral-500">
                        {c.translations.map((tr) => (
                          <Badge key={tr.locale} variant="outline">
                            {tr.locale.toUpperCase()}: {tr.name} ({tr.slug})
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        handleDelete(`/master-data/categories/${c.id}`)
                      }
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'colors' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>{tCommon('create')}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateColor} className="space-y-3">
                <div className="space-y-1">
                  <Label>{t('code')}</Label>
                  <Input
                    value={colorCode}
                    onChange={(e) => setColorCode(e.target.value)}
                    placeholder="RED"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('hexCode')}</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      className="h-10 w-14 p-1"
                    />
                    <Input
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>{t('nameVi')}</Label>
                  <Input
                    value={colorVi}
                    onChange={(e) => setColorVi(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('nameEn')}</Label>
                  <Input
                    value={colorEn}
                    onChange={(e) => setColorEn(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full">
                  {tCommon('create')}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>{t('colors')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-neutral-200">
                {colors.map((col) => (
                  <div
                    key={col.id}
                    className="flex items-center justify-between py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-6 w-6 rounded-full border border-neutral-300"
                        style={{ backgroundColor: col.hexCode }}
                      />
                      <div>
                        <p className="font-medium text-neutral-900">
                          {col.localizedName}{' '}
                          <span className="text-xs text-neutral-500">
                            ({col.code})
                          </span>
                        </p>
                        <div className="mt-1 flex gap-2">
                          {col.translations.map((tr) => (
                            <Badge key={tr.locale} variant="outline">
                              {tr.locale.toUpperCase()}: {tr.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        handleDelete(`/master-data/colors/${col.id}`)
                      }
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'sizes' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>{tCommon('create')}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateSize} className="space-y-3">
                <div className="space-y-1">
                  <Label>{t('code')}</Label>
                  <Input
                    value={sizeCode}
                    onChange={(e) => setSizeCode(e.target.value)}
                    placeholder="3XL"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('sortOrder')}</Label>
                  <Input
                    type="number"
                    value={sizeOrder}
                    onChange={(e) => setSizeOrder(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full">
                  {tCommon('create')}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>{t('sizes')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-neutral-200">
                {sizes.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between py-3"
                  >
                    <div className="flex items-center gap-3">
                      <Badge>{s.code}</Badge>
                      <span className="text-sm text-neutral-500">
                        {t('sortOrder')}: {s.sortOrder}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        handleDelete(`/master-data/sizes/${s.id}`)
                      }
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
