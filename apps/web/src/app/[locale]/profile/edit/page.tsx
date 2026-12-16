'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { LanguageSwitcher } from '@/components/language-switcher';
import { EditProfileSection } from '@/components/profile/edit-profile-section';
import { Button } from '@/components/ui/button';

export default function EditProfilePage() {
  const tAuth = useTranslations('auth');
  const locale = useLocale() as SupportedLocale;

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
        <EditProfileSection
          locale={locale}
          basePath={`/${locale}/profile`}
          loginPath={`/${locale}/login`}
        />
      </main>
    </div>
  );
}
