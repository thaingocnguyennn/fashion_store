'use client';

import { ShoppingBag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCart } from '@/components/cart-context';

export function CartButton() {
  const t = useTranslations('cart');
  const { totalItems, openCart } = useCart();

  return (
    <button
      type="button"
      onClick={openCart}
      className="relative inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D8D3C8] bg-white/70 px-3 text-xs font-medium text-[#0E0E0E] transition-colors hover:border-[#0E0E0E] hover:bg-white"
      aria-label={t('title')}
    >
      <ShoppingBag className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">{t('title')}</span>
      {totalItems > 0 && (
        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0E0E0E] px-1 font-mono-tech text-[10px] text-[#F7F5F0]">
          {totalItems}
        </span>
      )}
    </button>
  );
}
