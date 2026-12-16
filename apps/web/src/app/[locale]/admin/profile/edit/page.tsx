'use client';

import { useLocale } from 'next-intl';
import type { SupportedLocale } from '@fashion-store/shared';
import { EditProfileSection } from '@/components/profile/edit-profile-section';

export default function AdminEditProfilePage() {
  const locale = useLocale() as SupportedLocale;

  return (
    <EditProfileSection
      locale={locale}
      basePath={`/${locale}/admin/profile`}
      loginPath={`/${locale}/admin/login`}
    />
  );
}
