'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { LanguageSwitcher } from '@/components/language-switcher';
import { ChangePasswordSection } from '@/components/profile/change-password-section';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api';

export default function ChangePasswordPage() {
  const tAuth = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    apiClient
      .get('/auth/me', locale)
      .then(() => setCheckingAuth(false))
      .catch(() => router.replace(`/${locale}/login`));
  }, [locale, router]);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">
        {tCommon('loading')}
      </div>
    );
  }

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
          <LanguageSwitcher />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <ChangePasswordSection
          locale={locale}
          basePath={`/${locale}/profile`}
        />
      </main>
    </div>
  );
}
