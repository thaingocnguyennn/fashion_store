'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LogOut } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { LanguageSwitcher } from '@/components/language-switcher';
import { ProfileViewSection } from '@/components/profile/profile-view-section';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api';

export default function ProfileViewPage() {
  const tAuth = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const handleLogout = async () => {
    try {
      sessionStorage.removeItem('fashion_store_admin_user');
    } catch {
      // ignore
    }
    await apiClient.post('/auth/logout', undefined, locale).catch(() => {});
    router.replace(`/${locale}`);
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href={`/${locale}`}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
              {tAuth('backToStore')}
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              {tCommon('logout')}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <ProfileViewSection
          locale={locale}
          basePath={`/${locale}/profile`}
          loginPath={`/${locale}/login`}
        />
      </main>
    </div>
  );
}
