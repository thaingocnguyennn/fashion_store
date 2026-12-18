'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, Minus, Plus, ShoppingBag } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { CartButton } from '@/components/cart-button';
import { useCart } from '@/components/cart-context';
import { LanguageSwitcher } from '@/components/language-switcher';
import { apiClient } from '@/lib/api';

interface StoreVariant {
  id: string;
  sku: string;
  stock: number;
  price: string | number;
  compareAtPrice?: string | number | null;
  color: {
    id: string;
    code: string;
    hexCode: string;
    name: string;
  };
  size: {
    id: string;
    code: string;
    sortOrder: number;
  };
}

interface StoreProductDetail {
  id: string;
  code: string;
  basePrice: string | number;
  name: string;
  slug: string;
  description: string | null;
  category: { id: string; name: string; slug: string };
  material: { id: string; code: string; name: string } | null;
  totalStock: number;
  images: { id: string; url: string; colorId: string | null; isPrimary: boolean }[];
  variants: StoreVariant[];
}

function formatPrice(amount: string | number, locale: SupportedLocale) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num);
}

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const t = useTranslations('storefront');
  const tCart = useTranslations('cart');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const { addItem } = useCart();

  const [product, setProduct] = useState<StoreProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedColorId, setSelectedColorId] = useState<string>('');
  const [selectedSizeId, setSelectedSizeId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setLoading(true);
    apiClient
      .get<StoreProductDetail>(`/store/products/${params.id}`, locale)
      .then((data) => {
        setProduct(data);
        const firstVariant = data.variants[0];
        if (firstVariant) {
          setSelectedColorId(firstVariant.color.id);
          setSelectedSizeId(firstVariant.size.id);
        }
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [params.id, locale]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0] text-sm text-[#6F6C65]">
        {tCommon('loading')}
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F7F5F0] p-6">
        <p className="text-sm text-[#6F6C65]">{t('emptyProducts')}</p>
        <Link
          href={`/${locale}`}
          className="inline-flex items-center gap-2 rounded-full border border-[#0E0E0E] px-5 py-2 text-xs font-medium uppercase tracking-wider"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('backToCollection')}
        </Link>
      </div>
    );
  }

  const uniqueColors = Array.from(
    new Map(product.variants.map((v) => [v.color.id, v.color])).values(),
  );
  const uniqueSizes = Array.from(
    new Map(product.variants.map((v) => [v.size.id, v.size])).values(),
  ).sort((a, b) => a.sortOrder - b.sortOrder);

  const selectedColor = uniqueColors.find((c) => c.id === selectedColorId);
  const activeVariant = product.variants.find(
    (v) => v.color.id === selectedColorId && v.size.id === selectedSizeId,
  );

  const colorImages = product.images.filter(
    (img) => img.colorId === selectedColorId,
  );
  const galleryImages =
    colorImages.length > 0 ? colorImages : product.images;

  const displayPrice = activeVariant?.price ?? product.basePrice;

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#0E0E0E]">
      <header className="sticky top-0 z-40 border-b border-[#E4E0D8] bg-[#F7F5F0]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Link
            href={`/${locale}`}
            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#0E0E0E] hover:opacity-70"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('backToCollection')}
          </Link>
          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            <CartButton />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-12 px-4 py-12 sm:px-8 lg:grid-cols-12">
        {/* Left: Editorial Gallery */}
        <div className="space-y-4 lg:col-span-7">
          {galleryImages.map((img, idx) => (
            <div
              key={img.id ?? idx}
              className="overflow-hidden rounded-2xl border border-[#E4E0D8] bg-[#EFECE5]"
            >
              <div className="aspect-[3/4]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={`${product.name} ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Right: Sticky Product Details */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 space-y-8 rounded-2xl border border-[#E4E0D8] bg-white/70 p-6 backdrop-blur-sm sm:p-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#6F6C65]">
                <span>{product.category.name}</span>
                <span>·</span>
                <span>{product.code}</span>
              </div>
              <h1 className="font-editorial mt-3 text-3xl font-normal text-[#0E0E0E] sm:text-4xl">
                {product.name}
              </h1>
              <p className="mt-3 text-xl font-semibold text-[#0E0E0E]">
                {formatPrice(displayPrice, locale)}
              </p>
            </div>

            {/* Color Selector */}
            <div className="space-y-3 border-t border-[#E4E0D8] pt-6">
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em]">
                <span className="text-[#6F6C65]">{t('selectColor')}</span>
                <span className="font-medium text-[#0E0E0E]">
                  {selectedColor?.name}
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {uniqueColors.map((col) => {
                  const isSelected = col.id === selectedColorId;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        setSelectedColorId(col.id);
                        const firstAvailableForColor = product.variants.find(
                          (v) => v.color.id === col.id && v.stock > 0,
                        );
                        if (firstAvailableForColor) {
                          setSelectedSizeId(firstAvailableForColor.size.id);
                        }
                      }}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs transition-all ${
                        isSelected
                          ? 'border-[#0E0E0E] bg-[#0E0E0E] text-[#F7F5F0]'
                          : 'border-[#D8D3C8] bg-white text-[#0E0E0E] hover:border-[#0E0E0E]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/20"
                        style={{ backgroundColor: col.hexCode }}
                      />
                      {col.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Matrix */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em]">
                <span className="text-[#6F6C65]">{t('selectSize')}</span>
                <span className="font-mono-tech text-[#0E0E0E]">
                  {activeVariant && activeVariant.stock > 0
                    ? t('inStock', { count: activeVariant.stock })
                    : t('outOfStock')}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {uniqueSizes.map((sz) => {
                  const variant = product.variants.find(
                    (v) => v.color.id === selectedColorId && v.size.id === sz.id,
                  );
                  const available = Boolean(variant && variant.stock > 0);
                  const isSelected = sz.id === selectedSizeId;

                  return (
                    <button
                      key={sz.id}
                      type="button"
                      disabled={!variant}
                      onClick={() => setSelectedSizeId(sz.id)}
                      className={`h-11 rounded-lg border font-mono-tech text-xs font-medium transition-all ${
                        !variant
                          ? 'cursor-not-allowed border-[#E4E0D8] bg-[#EFECE5] text-[#B5B0A6] line-through'
                          : isSelected
                            ? 'border-[#0E0E0E] bg-[#0E0E0E] text-[#F7F5F0]'
                            : available
                              ? 'border-[#D8D3C8] bg-white text-[#0E0E0E] hover:border-[#0E0E0E]'
                              : 'border-[#E4E0D8] bg-[#F7F5F0] text-[#9E998F] line-through'
                      }`}
                    >
                      {sz.code}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Add to Bag */}
            <div className="space-y-3 border-t border-[#E4E0D8] pt-6">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-12 items-center rounded-full border border-[#D8D3C8] bg-white">
                  <button
                    type="button"
                    disabled={!activeVariant || activeVariant.stock <= 0 || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="h-full px-4 text-[#0E0E0E] hover:bg-[#EFECE5] disabled:opacity-40 rounded-l-full"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center font-mono-tech text-sm font-medium">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={
                      !activeVariant ||
                      activeVariant.stock <= 0 ||
                      quantity >= activeVariant.stock
                    }
                    onClick={() =>
                      setQuantity((q) =>
                        Math.min(activeVariant?.stock ?? 1, q + 1),
                      )
                    }
                    className="h-full px-4 text-[#0E0E0E] hover:bg-[#EFECE5] disabled:opacity-40 rounded-r-full"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!activeVariant || activeVariant.stock <= 0}
                  onClick={() => {
                    if (!activeVariant) return;
                    addItem(
                      {
                        variantId: activeVariant.id,
                        productId: product.id,
                        productName: product.name,
                        sku: activeVariant.sku,
                        colorName: activeVariant.color.name,
                        colorHex: activeVariant.color.hexCode,
                        sizeCode: activeVariant.size.code,
                        unitPrice: Number(activeVariant.price ?? product.basePrice),
                        imageUrl:
                          galleryImages[0]?.url ?? product.images[0]?.url ?? null,
                        maxStock: activeVariant.stock,
                      },
                      quantity,
                    );
                    setQuantity(1);
                  }}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#0E0E0E] px-6 text-xs font-medium uppercase tracking-[0.18em] text-[#F7F5F0] transition-colors hover:bg-[#2A2A2A] disabled:cursor-not-allowed disabled:bg-[#B5B0A6]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {activeVariant && activeVariant.stock > 0
                    ? tCart('addToCart')
                    : t('outOfStock')}
                </button>
              </div>
            </div>

            {/* Technical Specs */}
            <div className="space-y-2.5 border-t border-[#E4E0D8] pt-6 text-xs">
              <div className="flex justify-between">
                <span className="uppercase tracking-[0.14em] text-[#6F6C65]">
                  {t('skuLabel')}
                </span>
                <span className="font-mono-tech font-medium text-[#0E0E0E]">
                  {activeVariant?.sku ?? '—'}
                </span>
              </div>
              {product.material && (
                <div className="flex justify-between">
                  <span className="uppercase tracking-[0.14em] text-[#6F6C65]">
                    {t('materialLabel')}
                  </span>
                  <span className="font-medium text-[#0E0E0E]">
                    {product.material.name}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="uppercase tracking-[0.14em] text-[#6F6C65]">
                  {t('categoryLabel')}
                </span>
                <span className="font-medium text-[#0E0E0E]">
                  {product.category.name}
                </span>
              </div>
            </div>

            {/* Description */}
            {product.description && (
              <div className="border-t border-[#E4E0D8] pt-6">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#6F6C65]">
                  {t('descriptionLabel')}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#4A463F]">
                  {product.description}
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
