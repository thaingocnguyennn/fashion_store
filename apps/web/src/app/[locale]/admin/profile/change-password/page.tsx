'use client';

import { useLocale } from 'next-intl';
import type { SupportedLocale } from '@fashion-store/shared';
import { ChangePasswordSection } from '@/components/profile/change-password-section';

export default function AdminChangePasswordPage() {
  const locale = useLocale() as SupportedLocale;

  return (
    <ChangePasswordSection
      locale={locale}
      basePath={`/${locale}/admin/profile`}
    />
  );
}
