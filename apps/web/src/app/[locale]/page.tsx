'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { SupportedLocale } from '@fashion-store/shared';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Button } from '@/components/ui/button';
import { apiClient, type AuthUser } from '@/lib/api';

export default function StorefrontHomePage() {
  const t = useTranslations('storefront');
  const tAuth = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    apiClient
      .get<{ user: AuthUser }>('/auth/me', locale)
      .then((res) => setUser(res.user))
      .catch(() => setUser(null));
  }, [locale]);

  const handleLogout = async () => {
    await apiClient.post('/auth/logout', undefined, locale).catch(() => {});
    setUser(null);
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="border-b border-neutral-200">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href={`/${locale}`}
            className="text-lg font-bold tracking-tight text-neutral-900"
          >
            {t('brandName')}
          </Link>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            {user ? (
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-neutral-700">
                  {user.fullName}
                </span>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  {tCommon('logout')}
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href={`/${locale}/login`}>
                  <Button variant="outline" size="sm">
                    {tAuth('signIn')}
                  </Button>
                </Link>
                <Link href={`/${locale}/register`}>
                  <Button size="sm">{tAuth('signUp')}</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6">
        <span className="rounded-full border border-neutral-200 px-3 py-1 text-xs font-medium uppercase tracking-wider text-neutral-600">
          {t('collectionBadge')}
        </span>
        <h1 className="mt-6 max-w-2xl text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
          {t('heroTitle')}
        </h1>
        <p className="mt-4 max-w-xl text-base text-neutral-600">
          {t('heroSubtitle')}
        </p>
      </main>
    </div>
  );
}
