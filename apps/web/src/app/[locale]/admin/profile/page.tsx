'use client';

import { useLocale } from 'next-intl';
import type { SupportedLocale } from '@fashion-store/shared';
import { ProfileViewSection } from '@/components/profile/profile-view-section';

export default function AdminProfilePage() {
  const locale = useLocale() as SupportedLocale;

  return (
    <ProfileViewSection
      locale={locale}
      basePath={`/${locale}/admin/profile`}
      loginPath={`/${locale}/admin/login`}
    />
  );
}
