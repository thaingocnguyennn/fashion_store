'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import type { SupportedLocale } from '@fashion-store/shared';
import {
  ProductForm,
  type ProductInitialData,
} from '@/components/products/product-form';
import { ApiError, apiClient } from '@/lib/api';

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const t = useTranslations('admin.products');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [product, setProduct] = useState<ProductInitialData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<ProductInitialData>(`/products/${params.id}`, locale)
      .then(setProduct)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Product not found');
      });
  }, [params.id, locale]);

  if (error) {
    return (
      <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
        {error}
      </p>
    );
  }

  if (!product) {
    return <p className="text-sm text-neutral-500">{tCommon('loading')}</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-neutral-900">{t('editProduct')}</h1>
      <ProductForm initialData={product} />
    </div>
  );
}
