'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { useCart } from '@/components/cart-context';
import { formatVnd } from '@/lib/format';

export function CartDrawer() {
  const t = useTranslations('cart');
  const locale = useLocale() as SupportedLocale;
  const {
    items,
    totalItems,
    subtotal,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
  } = useCart();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0E0E0E]/40 backdrop-blur-xs transition-opacity"
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#E4E0D8] bg-[#F7F5F0] text-[#0E0E0E] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E4E0D8] px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4" />
            <h2 className="font-editorial text-2xl font-normal">
              {t('title')}
            </h2>
            <span className="font-mono-tech text-xs text-[#6F6C65]">
              ({totalItems})
            </span>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="rounded-full p-2 text-[#6F6C65] transition-colors hover:bg-[#EAE6DC] hover:text-[#0E0E0E]"
            aria-label="Close bag"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <ShoppingBag className="h-10 w-10 text-[#C5C0B6]" />
              <p className="text-sm text-[#6F6C65]">{t('empty')}</p>
              <button
                type="button"
                onClick={closeCart}
                className="rounded-full border border-[#0E0E0E] px-5 py-2 text-xs font-medium uppercase tracking-wider transition-colors hover:bg-[#0E0E0E] hover:text-[#F7F5F0]"
              >
                {t('continueShopping')}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E0D8]">
              {items.map((item) => (
                <li key={item.variantId} className="flex gap-4 py-4">
                  <Link
                    href={`/${locale}/products/${item.productId}`}
                    onClick={closeCart}
                    className="h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-[#E4E0D8] bg-[#EFECE5]"
                  >
                    {item.imageUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/${locale}/products/${item.productId}`}
                          onClick={closeCart}
                          className="font-editorial text-lg leading-tight font-medium hover:underline"
                        >
                          {item.productName}
                        </Link>
                        <div className="mt-1 flex items-center gap-2 text-xs text-[#6F6C65]">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full border border-black/15"
                            style={{ backgroundColor: item.colorHex }}
                          />
                          <span>{item.colorName}</span>
                          <span>·</span>
                          <span className="font-mono-tech">{item.sizeCode}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        className="text-[#8E8A82] transition-colors hover:text-rose-600"
                        title={t('remove')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-[#D8D3C8] bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity - 1)
                          }
                          className="px-2.5 py-1 text-[#0E0E0E] hover:bg-[#EFECE5] rounded-l-full"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center font-mono-tech text-xs">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.maxStock}
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity + 1)
                          }
                          className="px-2.5 py-1 text-[#0E0E0E] hover:bg-[#EFECE5] disabled:opacity-40 rounded-r-full"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <p className="text-sm font-semibold">
                        {formatVnd(item.unitPrice * item.quantity, locale)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-[#E4E0D8] bg-[#EFECE5]/70 px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="uppercase tracking-[0.14em] text-[#6F6C65]">
                {t('subtotal')}
              </span>
              <span className="text-lg font-semibold">
                {formatVnd(subtotal, locale)}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#6F6C65]">{t('shippingNote')}</p>

            <div className="mt-4 flex flex-col gap-2">
              <Link
                href={`/${locale}/checkout`}
                onClick={closeCart}
                className="flex h-11 w-full items-center justify-center rounded-full bg-[#0E0E0E] text-xs font-medium uppercase tracking-[0.18em] text-[#F7F5F0] transition-colors hover:bg-[#2A2A2A]"
              >
                {t('checkout')}
              </Link>
              <button
                type="button"
                onClick={closeCart}
                className="h-9 w-full text-xs font-medium uppercase tracking-[0.14em] text-[#5C5852] hover:text-[#0E0E0E]"
              >
                {t('continueShopping')}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
