'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowDownRight, ArrowUpRight, LogOut, Package, Search, User } from 'lucide-react';
import { ROLE_CODES, type SupportedLocale } from '@fashion-store/shared';
import { CartButton } from '@/components/cart-button';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Button } from '@/components/ui/button';
import { apiClient, type AuthUser } from '@/lib/api';

interface StoreCategory {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

interface StoreFiltersResponse {
  colors: { id: string; code: string; hexCode: string; name: string }[];
  sizes: { id: string; code: string }[];
  materials: { id: string; code: string; name: string }[];
}

interface StoreVariant {
  id: string;
  sku: string;
  stock: number;
  price: string | number;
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

interface StoreProduct {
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

export default function StorefrontHomePage() {
  const t = useTranslations('storefront');
  const tAuth = useTranslations('auth');
  const tCart = useTranslations('cart');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [filterOptions, setFilterOptions] = useState<StoreFiltersResponse>({
    colors: [],
    sizes: [],
    materials: [],
  });
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('');
  const [selectedColorId, setSelectedColorId] = useState<string>('');
  const [selectedSizeId, setSelectedSizeId] = useState<string>('');
  const [priceRange, setPriceRange] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeSwatches, setActiveSwatches] = useState<Record<string, string>>({});

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    apiClient
      .get<{ user: AuthUser }>('/auth/me', locale)
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));

    apiClient
      .get<StoreCategory[]>('/store/categories', locale)
      .then(setCategories)
      .catch(() => setCategories([]));

    apiClient
      .get<StoreFiltersResponse>('/store/filters', locale)
      .then(setFilterOptions)
      .catch(() =>
        setFilterOptions({ colors: [], sizes: [], materials: [] }),
      );
  }, [locale]);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    setLoadError(false);
    try {
      const params = new URLSearchParams();
      if (selectedCategoryId) params.set('categoryId', selectedCategoryId);
      if (selectedMaterialId) params.set('materialId', selectedMaterialId);
      if (selectedColorId) params.set('colorId', selectedColorId);
      if (selectedSizeId) params.set('sizeId', selectedSizeId);
      if (priceRange === 'under500') {
        params.set('maxPrice', '500000');
      } else if (priceRange === '500to1m') {
        params.set('minPrice', '500000');
        params.set('maxPrice', '1000000');
      } else if (priceRange === 'over1m') {
        params.set('minPrice', '1000000');
      }
      if (sortBy && sortBy !== 'newest') params.set('sort', sortBy);
      if (debouncedSearch) params.set('search', debouncedSearch);
      const q = params.toString();
      const res = await apiClient.get<{ items: StoreProduct[] }>(
        `/store/products${q ? `?${q}` : ''}`,
        locale,
      );
      setProducts(res.items);
    } catch {
      setProducts([]);
      setLoadError(true);
    } finally {
      setLoadingProducts(false);
    }
  }, [
    locale,
    selectedCategoryId,
    selectedMaterialId,
    selectedColorId,
    selectedSizeId,
    priceRange,
    sortBy,
    debouncedSearch,
  ]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleLogout = async () => {
    try {
      sessionStorage.removeItem('fashion_store_admin_user');
    } catch {
      // ignore
    }
    await apiClient.post('/auth/logout', undefined, locale).catch(() => {});
    setUser(null);
  };

  const featuredProduct = products[0];
  const featuredImage =
    featuredProduct?.images.find((i) => i.isPrimary)?.url ??
    featuredProduct?.images[0]?.url ??
    '/products/wool-jacket-black.jpg';

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#0E0E0E]">
      {/* Sticky Minimalist Header */}
      <header className="sticky top-0 z-40 border-b border-[#E4E0D8] bg-[#F7F5F0]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Link
            href={`/${locale}`}
            className="font-mono-tech text-xs font-medium tracking-[0.22em] text-[#0E0E0E] uppercase"
          >
            {t('brandName')}
          </Link>

          <nav className="hidden items-center gap-8 text-xs font-medium uppercase tracking-[0.16em] text-[#6F6C65] md:flex">
            <a href="#collection" className="transition-colors hover:text-[#0E0E0E]">
              {t('collectionHeading')}
            </a>
            <a href="#philosophy" className="transition-colors hover:text-[#0E0E0E]">
              {t('philosophyIndex')}
            </a>
            <Link
              href={`/${locale}/about`}
              className="transition-colors hover:text-[#0E0E0E]"
            >
              {t('aboutNav')}
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <CartButton />
            {!authChecked ? null : user ? (
              <div className="flex items-center gap-2">
                <Link
                  href={`/${locale}/orders`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D8D3C8] bg-white/70 px-3 text-xs font-medium text-[#0E0E0E] transition-colors hover:bg-white"
                >
                  <Package className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">{tCart('myOrders')}</span>
                </Link>
                <Link
                  href={`/${locale}/profile`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D8D3C8] bg-white/70 px-3 text-xs font-medium text-[#0E0E0E] transition-colors hover:bg-white"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{user.fullName}</span>
                </Link>
                {user.roleCode !== ROLE_CODES.CUSTOMER && (
                  <Link href={`/${locale}/admin`}>
                    <Button variant="ghost" size="sm" className="text-xs">
                      {t('adminPortal')}
                    </Button>
                  </Link>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="h-8 rounded-full border-[#D8D3C8] bg-transparent px-3 text-xs hover:bg-[#0E0E0E] hover:text-[#F7F5F0]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{tCommon('logout')}</span>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href={`/${locale}/login`}>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-full border-[#D8D3C8] bg-transparent px-4 text-xs hover:bg-[#0E0E0E] hover:text-[#F7F5F0]"
                  >
                    {tAuth('signIn')}
                  </Button>
                </Link>
                <Link href={`/${locale}/register`}>
                  <Button
                    size="sm"
                    className="h-8 rounded-full bg-[#0E0E0E] px-4 text-xs text-[#F7F5F0] hover:bg-[#2A2A2A]"
                  >
                    {tAuth('signUp')}
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Asymmetric Hero */}
      <section className="mx-auto grid max-w-7xl gap-10 border-b border-[#E4E0D8] px-4 py-12 sm:px-8 lg:grid-cols-12 lg:items-end lg:py-20">
        <div className="space-y-8 lg:col-span-7">
          <div className="flex items-center gap-3">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#6F6C65]">
              {t('collectionBadge')}
            </span>
            <span className="h-px flex-1 bg-[#E4E0D8]" />
          </div>

          <h1 className="font-editorial text-5xl leading-[1.02] font-normal tracking-tight text-[#0E0E0E] sm:text-7xl lg:text-[5.25rem]">
            {t('heroTitle')} <br />
            <span className="italic text-[#4A463F]">{t('heroTitleItalic')}</span>
          </h1>

          <p className="max-w-lg text-sm leading-relaxed text-[#5C5852] sm:text-base">
            {t('heroSubtitle')}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href="#collection"
              className="group inline-flex items-center gap-3 rounded-full bg-[#0E0E0E] px-7 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F7F5F0] transition-all hover:bg-[#2A2A2A]"
            >
              {t('exploreCollection')}
              <ArrowDownRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </a>
            {featuredProduct && (
              <Link
                href={`/${locale}/products/${featuredProduct.id}`}
                className="inline-flex items-center gap-2 border-b border-[#0E0E0E] pb-1 text-xs font-medium uppercase tracking-[0.14em] text-[#0E0E0E] transition-opacity hover:opacity-70"
              >
                {t('featuredPiece')}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="group relative overflow-hidden rounded-2xl border border-[#E4E0D8] bg-[#EFECE5]">
            <div className="aspect-[3/4] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featuredImage}
                alt={featuredProduct?.name ?? 'Featured look'}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            </div>
            {featuredProduct && (
              <Link
                href={`/${locale}/products/${featuredProduct.id}`}
                className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-xl border border-white/40 bg-[#F7F5F0]/90 px-4 py-3 backdrop-blur-md transition-transform duration-300 group-hover:-translate-y-0.5"
              >
                <div>
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#6F6C65]">
                    01 · {featuredProduct.code}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#0E0E0E]">
                    {featuredProduct.name}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0E0E0E]">
                  {formatPrice(featuredProduct.basePrice, locale)}
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Marquee Ticker */}
      <div className="overflow-hidden border-b border-[#E4E0D8] bg-[#0E0E0E] py-3 text-[#F7F5F0]">
        <div className="animate-marquee font-mono-tech text-[11px] tracking-[0.25em] uppercase">
          <span>{t('marquee')}</span>
          <span>{t('marquee')}</span>
          <span>{t('marquee')}</span>
          <span>{t('marquee')}</span>
        </div>
      </div>

      {/* Curated Collection Grid */}
      <section id="collection" className="mx-auto max-w-7xl px-4 py-16 sm:px-8 lg:py-24">
        <div className="flex flex-col justify-between gap-6 border-b border-[#E4E0D8] pb-8 md:flex-row md:items-end">
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#6F6C65]">
              01 / CATALOGUE
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-normal tracking-tight text-[#0E0E0E] sm:text-5xl">
              {t('collectionHeading')}
            </h2>
            <p className="mt-2 max-w-md text-sm text-[#5C5852]">
              {t('collectionSubheading')}
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6F6C65]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="h-10 w-full rounded-full border border-[#D8D3C8] bg-white/70 pl-10 pr-4 text-sm text-[#0E0E0E] placeholder:text-[#8E8A82] focus:border-[#0E0E0E] focus:outline-none"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('')}
            className={`rounded-full px-4 py-1.5 text-xs font-medium tracking-wide transition-colors ${
              selectedCategoryId === ''
                ? 'bg-[#0E0E0E] text-[#F7F5F0]'
                : 'border border-[#D8D3C8] bg-transparent text-[#5C5852] hover:border-[#0E0E0E] hover:text-[#0E0E0E]'
            }`}
          >
            {t('allCategories')}
          </button>
          {categories
            .filter((c) => c.productCount > 0)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium tracking-wide transition-colors ${
                  selectedCategoryId === cat.id
                    ? 'bg-[#0E0E0E] text-[#F7F5F0]'
                    : 'border border-[#D8D3C8] bg-transparent text-[#5C5852] hover:border-[#0E0E0E] hover:text-[#0E0E0E]'
                }`}
              >
                {cat.name} ({cat.productCount})
              </button>
            ))}
        </div>

        {/* Advanced Filters & Sorting */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-b border-[#E4E0D8] pb-5">
          <select
            value={selectedMaterialId}
            onChange={(e) => setSelectedMaterialId(e.target.value)}
            aria-label={t('filterMaterial')}
            className="h-9 rounded-full border border-[#D8D3C8] bg-white/75 px-3.5 text-xs text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
          >
            <option value="">{t('allMaterials')}</option>
            {filterOptions.materials.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            value={selectedColorId}
            onChange={(e) => setSelectedColorId(e.target.value)}
            aria-label={t('filterColor')}
            className="h-9 rounded-full border border-[#D8D3C8] bg-white/75 px-3.5 text-xs text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
          >
            <option value="">{t('allColors')}</option>
            {filterOptions.colors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={selectedSizeId}
            onChange={(e) => setSelectedSizeId(e.target.value)}
            aria-label={t('filterSize')}
            className="h-9 rounded-full border border-[#D8D3C8] bg-white/75 px-3.5 text-xs text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
          >
            <option value="">{t('allSizes')}</option>
            {filterOptions.sizes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code}
              </option>
            ))}
          </select>

          <select
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value)}
            aria-label={t('priceRange')}
            className="h-9 rounded-full border border-[#D8D3C8] bg-white/75 px-3.5 text-xs text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
          >
            <option value="">{t('allPrices')}</option>
            <option value="under500">{t('priceUnder500')}</option>
            <option value="500to1m">{t('price500to1m')}</option>
            <option value="over1m">{t('priceOver1m')}</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label={t('sortBy')}
            className="h-9 rounded-full border border-[#D8D3C8] bg-white/75 px-3.5 text-xs font-medium text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none sm:ml-auto"
          >
            <option value="newest">{t('sortNewest')}</option>
            <option value="price_asc">{t('sortPriceAsc')}</option>
            <option value="price_desc">{t('sortPriceDesc')}</option>
          </select>

          {(selectedCategoryId ||
            selectedMaterialId ||
            selectedColorId ||
            selectedSizeId ||
            priceRange ||
            sortBy !== 'newest' ||
            searchInput) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('');
                setSelectedMaterialId('');
                setSelectedColorId('');
                setSelectedSizeId('');
                setPriceRange('');
                setSortBy('newest');
                setSearchInput('');
              }}
              className="h-9 rounded-full border border-[#0E0E0E] px-3.5 text-xs font-medium text-[#0E0E0E] transition-colors hover:bg-[#0E0E0E] hover:text-[#F7F5F0]"
            >
              {t('resetFilters')}
            </button>
          )}
        </div>

        {/* Product Grid */}
        {loadingProducts ? (
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="space-y-3">
                <div className="aspect-[3/4] animate-pulse rounded-xl bg-[#EAE6DC]" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-[#EAE6DC]" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-[#EAE6DC]" />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="py-20 text-center">
            <p className="text-sm text-rose-700">{tAuth('connectionError')}</p>
            <button
              type="button"
              onClick={loadProducts}
              className="mt-4 rounded-full border border-[#0E0E0E] px-5 py-2 text-xs font-medium uppercase tracking-wider hover:bg-[#0E0E0E] hover:text-[#F7F5F0]"
            >
              Retry
            </button>
          </div>
        ) : products.length === 0 ? (
          <p className="py-20 text-center text-sm text-[#6F6C65]">
            {t('emptyProducts')}
          </p>
        ) : (
          <div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product, index) => {
              const uniqueColors = Array.from(
                new Map(
                  product.variants.map((v) => [v.color.id, v.color]),
                ).values(),
              );
              const uniqueSizes = Array.from(
                new Map(
                  product.variants.map((v) => [v.size.id, v.size]),
                ).values(),
              ).sort((a, b) => a.sortOrder - b.sortOrder);

              const selectedColorId =
                activeSwatches[product.id] ?? uniqueColors[0]?.id;
              const matchedColorImage = product.images.find(
                (img) => img.colorId === selectedColorId,
              );
              const displayImage =
                matchedColorImage?.url ??
                product.images.find((img) => img.isPrimary)?.url ??
                product.images[0]?.url;

              return (
                <article key={product.id} className="group flex flex-col">
                  <div className="mb-2.5 flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#6F6C65]">
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <span>{product.material?.name ?? product.category.name}</span>
                  </div>

                  <Link
                    href={`/${locale}/products/${product.id}`}
                    className="relative block aspect-[3/4] overflow-hidden rounded-xl border border-[#E4E0D8] bg-[#EFECE5]"
                  >
                    {displayImage && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={displayImage}
                        alt={product.name}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    )}
                    <div className="absolute bottom-3 right-3 translate-y-2 rounded-full bg-[#0E0E0E] px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-[#F7F5F0] opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                      {t('viewPiece')} →
                    </div>
                  </Link>

                  <div className="mt-4 flex items-start justify-between gap-4">
                    <div>
                      <Link
                        href={`/${locale}/products/${product.id}`}
                        className="font-editorial text-xl font-medium text-[#0E0E0E] transition-opacity hover:opacity-70"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-0.5 font-mono-tech text-[11px] text-[#6F6C65]">
                        {uniqueSizes.map((s) => s.code).join(' · ')}
                      </p>
                    </div>
                    <p className="whitespace-nowrap text-sm font-semibold text-[#0E0E0E]">
                      {formatPrice(product.basePrice, locale)}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {uniqueColors.map((col) => {
                        const isSelected = col.id === selectedColorId;
                        return (
                          <button
                            key={col.id}
                            type="button"
                            title={col.name}
                            onClick={() =>
                              setActiveSwatches((prev) => ({
                                ...prev,
                                [product.id]: col.id,
                              }))
                            }
                            className={`h-4 w-4 rounded-full border transition-transform ${
                              isSelected
                                ? 'scale-110 border-[#0E0E0E] ring-1 ring-[#0E0E0E] ring-offset-2 ring-offset-[#F7F5F0]'
                                : 'border-[#CFCAC0] hover:scale-110'
                            }`}
                            style={{ backgroundColor: col.hexCode }}
                          />
                        );
                      })}
                    </div>
                    <span className="font-mono-tech text-[11px] text-[#6F6C65]">
                      {product.totalStock > 0
                        ? t('inStock', { count: product.totalStock })
                        : t('outOfStock')}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Editorial Philosophy Section */}
      <section
        id="philosophy"
        className="border-t border-[#E4E0D8] bg-[#EFECE5] px-4 py-20 sm:px-8"
      >
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#6F6C65]">
              02 / {t('philosophyIndex')}
            </p>
            <h2 className="font-editorial mt-3 text-4xl font-normal italic text-[#0E0E0E] sm:text-5xl">
              {t('philosophyTitle')}
            </h2>
          </div>
          <div className="lg:col-span-7">
            <p className="max-w-2xl text-base leading-relaxed text-[#4A463F]">
              {t('philosophyBody')}
            </p>
          </div>
        </div>
      </section>

      {/* Minimalist Footer */}
      <footer className="border-t border-[#E4E0D8] px-4 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#6F6C65]">
          <span>{t('brandName')}</span>
          <div className="flex items-center gap-6">
            <Link href={`/${locale}/about`} className="hover:text-[#0E0E0E]">
              {t('aboutNav')}
            </Link>
            <span>{t('footerTagline')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
