'use client';

import { useTranslations } from 'next-intl';
import { ProductForm } from '@/components/products/product-form';

export default function NewProductPage() {
  const t = useTranslations('admin.products');

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-neutral-900">{t('addProduct')}</h1>
      <ProductForm />
    </div>
  );
}
