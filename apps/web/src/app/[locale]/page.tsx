'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { LogOut, User } from 'lucide-react';
import { ROLE_CODES, type SupportedLocale } from '@fashion-store/shared';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Button } from '@/components/ui/button';
import { apiClient, type AuthUser } from '@/lib/api';

export default function StorefrontHomePage() {
  const t = useTranslations('storefront');
  const tAuth = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    apiClient
      .get<{ user: AuthUser }>('/auth/me', locale)
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));
  }, [locale]);

  const handleLogout = async () => {
    try {
      sessionStorage.removeItem('fashion_store_admin_user');
    } catch {
      // ignore storage errors
    }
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
            {!authChecked ? null : user ? (
              <div className="flex items-center gap-3">
                <Link
                  href={`/${locale}/profile`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-700 hover:text-neutral-900 hover:underline"
                >
                  <User className="h-4 w-4 text-neutral-500" />
                  {user.fullName}
                </Link>
                {user.roleCode !== ROLE_CODES.CUSTOMER && (
                  <Link href={`/${locale}/admin`}>
                    <Button variant="ghost" size="sm">
                      {t('adminPortal')}
                    </Button>
                  </Link>
                )}
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut className="h-3.5 w-3.5" />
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
