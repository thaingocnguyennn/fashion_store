'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { ImagePlus, Star, Trash2 } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, apiClient } from '@/lib/api';

interface CategoryOption {
  id: string;
  localizedName: string;
  translations: { locale: 'vi' | 'en'; name: string; slug: string }[];
}

interface MaterialOption {
  id: string;
  code: string;
  localizedName: string;
}

interface ColorOption {
  id: string;
  code: string;
  hexCode: string;
  localizedName: string;
}

interface SizeOption {
  id: string;
  code: string;
}

export interface VariantRow {
  colorId: string;
  sizeId: string;
  colorLabel: string;
  colorHex: string;
  sizeCode: string;
  sku: string;
  stock: number;
  price: string;
}

export interface ProductImageRow {
  url: string;
  colorId: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductInitialData {
  id: string;
  code: string;
  basePrice: string | number;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  categoryId: string;
  materialId?: string | null;
  translations: {
    locale: 'vi' | 'en';
    name: string;
    slug: string;
    material?: string | null;
    description?: string | null;
  }[];
  variants: {
    colorId: string;
    sizeId: string;
    sku: string;
    stock: number;
    price?: string | number | null;
    color: { code: string; hexCode: string };
    size: { code: string };
  }[];
  images?: {
    url: string;
    colorId?: string | null;
    isPrimary: boolean;
    sortOrder: number;
  }[];
}

export function ProductForm({
  initialData,
}: {
  initialData?: ProductInitialData;
}) {
  const t = useTranslations('admin.products');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [materials, setMaterials] = useState<MaterialOption[]>([]);
  const [colors, setColors] = useState<ColorOption[]>([]);
  const [sizes, setSizes] = useState<SizeOption[]>([]);

  const viTrans = initialData?.translations.find((tr) => tr.locale === 'vi');
  const enTrans = initialData?.translations.find((tr) => tr.locale === 'en');

  const [code, setCode] = useState(initialData?.code ?? '');
  const [categoryId, setCategoryId] = useState(initialData?.categoryId ?? '');
  const [materialId, setMaterialId] = useState(initialData?.materialId ?? '');
  const [basePrice, setBasePrice] = useState(
    initialData ? String(initialData.basePrice) : '0',
  );
  const [status, setStatus] = useState<'DRAFT' | 'ACTIVE' | 'ARCHIVED'>(
    initialData?.status ?? 'DRAFT',
  );

  const [nameVi, setNameVi] = useState(viTrans?.name ?? '');
  const [slugVi, setSlugVi] = useState(viTrans?.slug ?? '');
  const [descVi, setDescVi] = useState(viTrans?.description ?? '');

  const [nameEn, setNameEn] = useState(enTrans?.name ?? '');
  const [slugEn, setSlugEn] = useState(enTrans?.slug ?? '');
  const [descEn, setDescEn] = useState(enTrans?.description ?? '');
  const [bulkStock, setBulkStock] = useState('');

  const [selectedColorIds, setSelectedColorIds] = useState<string[]>(() =>
    Array.from(new Set(initialData?.variants.map((v) => v.colorId) ?? [])),
  );
  const [selectedSizeIds, setSelectedSizeIds] = useState<string[]>(() =>
    Array.from(new Set(initialData?.variants.map((v) => v.sizeId) ?? [])),
  );
  const [variants, setVariants] = useState<VariantRow[]>(() =>
    (initialData?.variants ?? []).map((v) => ({
      colorId: v.colorId,
      sizeId: v.sizeId,
      colorLabel: v.color.code,
      colorHex: v.color.hexCode,
      sizeCode: v.size.code,
      sku: v.sku,
      stock: v.stock,
      price: v.price !== null && v.price !== undefined ? String(v.price) : '',
    })),
  );
  const [images, setImages] = useState<ProductImageRow[]>(() =>
    (initialData?.images ?? []).map((img, idx) => ({
      url: img.url,
      colorId: img.colorId ?? '',
      isPrimary: img.isPrimary,
      sortOrder: img.sortOrder ?? idx,
    })),
  );
  const [uploading, setUploading] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiClient.get<CategoryOption[]>('/master-data/categories', locale),
      apiClient.get<MaterialOption[]>('/master-data/materials', locale),
      apiClient.get<ColorOption[]>('/master-data/colors', locale),
      apiClient.get<SizeOption[]>('/master-data/sizes', locale),
    ])
      .then(([cats, mats, cols, szs]) => {
        setCategories(cats);
        setMaterials(mats);
        setColors(cols);
        setSizes(szs);
        if (cats.length > 0) {
          setCategoryId((prev) => prev || cats[0].id);
          const defaultCat =
            cats.find((c) => c.id === initialData?.categoryId) ?? cats[0];
          const defaultViSlug =
            defaultCat.translations.find((tr) => tr.locale === 'vi')?.slug ?? '';
          const defaultEnSlug =
            defaultCat.translations.find((tr) => tr.locale === 'en')?.slug ?? '';
          setSlugVi((prev) => prev || defaultViSlug);
          setSlugEn((prev) => prev || defaultEnSlug);
        }
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Failed to load options');
      });
  }, [locale, initialData?.categoryId]);

  const toggleId = (list: string[], id: string, setter: (v: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleGenerateMatrix = () => {
    const existingMap = new Map<string, VariantRow>();
    for (const v of variants) {
      existingMap.set(`${v.colorId}:${v.sizeId}`, v);
    }

    const nextVariants: VariantRow[] = [];
    const prefix = (code || 'PRD').toUpperCase().trim();

    for (const colorId of selectedColorIds) {
      const color = colors.find((c) => c.id === colorId);
      if (!color) continue;

      for (const sizeId of selectedSizeIds) {
        const size = sizes.find((s) => s.id === sizeId);
        if (!size) continue;

        const key = `${colorId}:${sizeId}`;
        const prev = existingMap.get(key);

        nextVariants.push(
          prev ?? {
            colorId,
            sizeId,
            colorLabel: `${color.localizedName} (${color.code})`,
            colorHex: color.hexCode,
            sizeCode: size.code,
            sku: `${prefix}-${color.code}-${size.code}`,
            stock: 0,
            price: '',
          },
        );
      }
    }

    setVariants(nextVariants);
  };

  const updateVariantRow = (
    index: number,
    patch: Partial<Pick<VariantRow, 'sku' | 'stock' | 'price'>>,
  ) => {
    setVariants((prev) =>
      prev.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  };

  const removeVariantRow = (index: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const handleApplyBulkStock = () => {
    const qty = Math.max(0, Math.floor(Number(bulkStock) || 0));
    setVariants((prev) => prev.map((row) => ({ ...row, stock: qty })));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!initialData && !code.trim()) {
      setError(t('validationCodeRequired'));
      return;
    }
    if (!categoryId) {
      setError(t('validationCategoryRequired'));
      return;
    }
    if (Number.isNaN(Number(basePrice)) || Number(basePrice) < 0) {
      setError(t('validationBasePrice'));
      return;
    }
    if (!nameVi.trim()) {
      setError(t('validationNameViRequired'));
      return;
    }
    if (!slugVi.trim()) {
      setError(t('validationSlugViRequired'));
      return;
    }
    if (!nameEn.trim()) {
      setError(t('validationNameEnRequired'));
      return;
    }
    if (!slugEn.trim()) {
      setError(t('validationSlugEnRequired'));
      return;
    }
    if (variants.length === 0) {
      setError(t('validationVariantsRequired'));
      return;
    }
    if (variants.some((v) => !v.sku.trim())) {
      setError(t('validationSkuRequired'));
      return;
    }

    setSaving(true);

    const payload = {
      ...(initialData ? {} : { code }),
      basePrice: Number(basePrice),
      status,
      categoryId,
      materialId: materialId || null,
      translations: [
        {
          locale: 'vi',
          name: nameVi,
          slug: slugVi,
          description: descVi || undefined,
        },
        {
          locale: 'en',
          name: nameEn,
          slug: slugEn,
          description: descEn || undefined,
        },
      ],
      variants: variants.map((v) => ({
        colorId: v.colorId,
        sizeId: v.sizeId,
        sku: v.sku,
        stock: Number(v.stock) || 0,
        price: v.price ? Number(v.price) : undefined,
      })),
      images: images.map((img, idx) => ({
        url: img.url,
        colorId: img.colorId || undefined,
        isPrimary: img.isPrimary,
        sortOrder: idx,
      })),
    };

    try {
      if (initialData) {
        await apiClient.patch(`/products/${initialData.id}`, payload, locale);
      } else {
        await apiClient.post('/products', payload, locale);
      }
      router.push(`/${locale}/admin/products`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError(null);
    setUploading(true);

    try {
      const uploaded: ProductImageRow[] = [];
      for (const file of files) {
        const res = await apiClient.upload('/media/upload', file, locale);
        uploaded.push({
          url: res.url,
          colorId: '',
          isPrimary: images.length === 0 && uploaded.length === 0,
          sortOrder: images.length + uploaded.length,
        });
      }
      setImages((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const setPrimaryImage = (index: number) => {
    setImages((prev) =>
      prev.map((img, i) => ({ ...img, isPrimary: i === index })),
    );
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const viSlugOptions = Array.from(
    new Set(
      categories
        .map((c) => c.translations.find((tr) => tr.locale === 'vi')?.slug)
        .filter((s): s is string => Boolean(s)),
    ),
  );
  const enSlugOptions = Array.from(
    new Set(
      categories
        .map((c) => c.translations.find((tr) => tr.locale === 'en')?.slug)
        .filter((s): s is string => Boolean(s)),
    ),
  );

  const handleCategoryChange = (nextCategoryId: string) => {
    setCategoryId(nextCategoryId);
    const cat = categories.find((c) => c.id === nextCategoryId);
    if (cat && !initialData) {
      const viSlug = cat.translations.find((tr) => tr.locale === 'vi')?.slug;
      const enSlug = cat.translations.find((tr) => tr.locale === 'en')?.slug;
      if (viSlug) setSlugVi(viSlug);
      if (enSlug) setSlugEn(enSlug);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t('generalInfo')}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-5">
          <div className="space-y-1">
            <Label>{t('code')}</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              disabled={Boolean(initialData)}
              placeholder="FS-POLO-001"
              required
            />
          </div>
          <div className="space-y-1">
            <Label>{t('category')}</Label>
            <select
              value={categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="flex h-10 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm"
              required
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.localizedName}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label>{t('material')}</Label>
            <select
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value)}
              className="flex h-10 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">{t('selectMaterial')}</option>
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.localizedName} ({m.code})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label>{t('basePrice')}</Label>
            <Input
              type="number"
              min="0"
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1">
            <Label>{tCommon('status')}</Label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'DRAFT' | 'ACTIVE' | 'ARCHIVED')
              }
              className="flex h-10 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('translations')}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>{t('nameVi')} <span className="text-red-500">*</span></Label>
              <Input
                value={nameVi}
                onChange={(e) => setNameVi(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>{t('slugVi')} <span className="text-red-500">*</span></Label>
              <select
                value={slugVi}
                onChange={(e) => setSlugVi(e.target.value)}
                className="flex h-10 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm"
                required
              >
                {viSlugOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>{t('descVi')}</Label>
              <textarea
                value={descVi}
                onChange={(e) => setDescVi(e.target.value)}
                rows={3}
                className="w-full rounded-md border border-neutral-200 p-3 text-sm"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <Label>{t('nameEn')} <span className="text-red-500">*</span></Label>
              <Input
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>{t('slugEn')} <span className="text-red-500">*</span></Label>
              <select
                value={slugEn}
                onChange={(e) => setSlugEn(e.target.value)}
                className="flex h-10 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm"
                required
              >
                {enSlugOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>{t('descEn')}</Label>
              <textarea
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                rows={3}
                className="w-full rounded-md border border-neutral-200 p-3 text-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('variantMatrix')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>{t('selectColors')}</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {colors.map((c) => {
                  const selected = selectedColorIds.includes(c.id);
                  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError(null);
    setUploading(true);

    try {
      const uploaded: ProductImageRow[] = [];
      for (const file of files) {
        const res = await apiClient.upload('/media/upload', file, locale);
        uploaded.push({
          url: res.url,
          colorId: '',
          isPrimary: images.length === 0 && uploaded.length === 0,
          sortOrder: images.length + uploaded.length,
        });
      }
      setImages((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const setPrimaryImage = (index: number) => {
    setImages((prev) =>
      prev.map((img, i) => ({ ...img, isPrimary: i === index })),
    );
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        toggleId(selectedColorIds, c.id, setSelectedColorIds)
                      }
                      className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm ${
                        selected
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-200 bg-white text-neutral-800'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-neutral-300"
                        style={{ backgroundColor: c.hexCode }}
                      />
                      {c.localizedName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <Label>{t('selectSizes')}</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const selected = selectedSizeIds.includes(s.id);
                  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError(null);
    setUploading(true);

    try {
      const uploaded: ProductImageRow[] = [];
      for (const file of files) {
        const res = await apiClient.upload('/media/upload', file, locale);
        uploaded.push({
          url: res.url,
          colorId: '',
          isPrimary: images.length === 0 && uploaded.length === 0,
          sortOrder: images.length + uploaded.length,
        });
      }
      setImages((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const setPrimaryImage = (index: number) => {
    setImages((prev) =>
      prev.map((img, i) => ({ ...img, isPrimary: i === index })),
    );
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        toggleId(selectedSizeIds, s.id, setSelectedSizeIds)
                      }
                      className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
                        selected
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-200 bg-white text-neutral-800'
                      }`}
                    >
                      {s.code}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleGenerateMatrix}
              disabled={
                selectedColorIds.length === 0 || selectedSizeIds.length === 0
              }
            >
              {t('generateMatrix')}
            </Button>

            {variants.length > 0 && (
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min="0"
                  value={bulkStock}
                  onChange={(e) => setBulkStock(e.target.value)}
                  placeholder={t('bulkStockPlaceholder')}
                  className="h-9 w-36"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleApplyBulkStock}
                >
                  {t('applyBulkStock')}
                </Button>
              </div>
            )}
          </div>

          {variants.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-500">
                    <th className="py-2 pr-3">{t('color')}</th>
                    <th className="py-2 pr-3">{t('size')}</th>
                    <th className="py-2 pr-3">{t('sku')}</th>
                    <th className="py-2 pr-3">{t('priceOverride')}</th>
                    <th className="py-2 pr-3">{t('stock')}</th>
                    <th className="py-2">{tCommon('actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {variants.map((row, idx) => (
                    <tr key={`${row.colorId}-${row.sizeId}`}>
                      <td className="py-2 pr-3">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-neutral-300"
                            style={{ backgroundColor: row.colorHex }}
                          />
                          {row.colorLabel}
                        </span>
                      </td>
                      <td className="py-2 pr-3 font-medium">{row.sizeCode}</td>
                      <td className="py-2 pr-3">
                        <Input
                          value={row.sku}
                          onChange={(e) =>
                            updateVariantRow(idx, { sku: e.target.value })
                          }
                          required
                        />
                      </td>
                      <td className="py-2 pr-3">
                        <Input
                          type="number"
                          min="0"
                          value={row.price}
                          onChange={(e) =>
                            updateVariantRow(idx, { price: e.target.value })
                          }
                          placeholder={basePrice}
                        />
                      </td>
                      <td className="py-2 pr-3">
                        <Input
                          type="number"
                          min="0"
                          value={row.stock}
                          onChange={(e) =>
                            updateVariantRow(idx, {
                              stock: Number(e.target.value) || 0,
                            })
                          }
                          required
                        />
                      </td>
                      <td className="py-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          title={t('removeVariant')}
                          onClick={() => removeVariantRow(idx)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{t('images')}</CardTitle>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100">
            <ImagePlus className="h-4 w-4" />
            {uploading ? t('uploading') : t('uploadImages')}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              className="hidden"
              onChange={handleImageUpload}
              disabled={uploading}
            />
          </label>
        </CardHeader>
        <CardContent>
          {images.length === 0 ? (
            <p className="text-sm text-neutral-500">{t('noImages')}</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
              {images.map((img, idx) => (
                <div
                  key={`${img.url}-${idx}`}
                  className="overflow-hidden rounded-lg border border-neutral-200 bg-white"
                >
                  <div className="aspect-square bg-neutral-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={`Product ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-2 p-2">
                    <select
                      value={img.colorId}
                      onChange={(e) =>
                        setImages((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, colorId: e.target.value } : row,
                          ),
                        )
                      }
                      className="h-8 w-full rounded-md border border-neutral-200 bg-white px-2 text-xs"
                    >
                      <option value="">{t('allColors')}</option>
                      {colors.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.localizedName}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center justify-between">
                      <Button
                        type="button"
                        size="sm"
                        variant={img.isPrimary ? 'default' : 'outline'}
                        onClick={() => setPrimaryImage(idx)}
                      >
                        <Star className="h-3.5 w-3.5" />
                        {img.isPrimary ? t('primary') : t('setPrimary')}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => removeImage(idx)}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(`/${locale}/admin/products`)}
        >
          {tCommon('cancel')}
        </Button>
        <Button type="submit" disabled={saving || !categoryId}>
          {saving ? tCommon('saving') : tCommon('save')}
        </Button>
      </div>
    </form>
  );
}
