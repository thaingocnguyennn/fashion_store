'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { ArrowLeft, KeyRound, LogOut, Pencil } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiClient } from '@/lib/api';

interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  phone?: string | null;
  dateOfBirth?: string | null;
  lastLoginAt?: string | null;
  createdAt: string;
  role: { code: string; name: string };
}

export default function ProfileViewPage() {
  const t = useTranslations('profile');
  const tAuth = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<UserProfile>('/auth/profile', locale)
      .then(setProfile)
      .catch(() => {
        router.replace(`/${locale}/login`);
      })
      .finally(() => setLoading(false));
  }, [locale, router]);

  const handleLogout = async () => {
    try {
      sessionStorage.removeItem('fashion_store_admin_user');
    } catch {
      // ignore
    }
    await apiClient.post('/auth/logout', undefined, locale).catch(() => {});
    router.replace(`/${locale}`);
  };

  if (loading || !profile) {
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
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              {tCommon('logout')}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">
              {t('title')}
            </h1>
            <p className="text-sm text-neutral-500">{t('subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/${locale}/profile/edit`}>
              <Button variant="outline">
                <Pencil className="h-4 w-4" />
                {t('editProfileBtn')}
              </Button>
            </Link>
            <Link href={`/${locale}/profile/change-password`}>
              <Button>
                <KeyRound className="h-4 w-4" />
                {t('changePasswordTitle')}
              </Button>
            </Link>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{t('infoTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('fullName')}
              </p>
              <p className="mt-1 text-sm font-medium text-neutral-900">
                {profile.fullName}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('email')}
              </p>
              <p className="mt-1 text-sm font-medium text-neutral-900">
                {profile.email}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('phone')}
              </p>
              <p className="mt-1 text-sm text-neutral-800">
                {profile.phone ?? '—'}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('gender')}
              </p>
              <p className="mt-1 text-sm text-neutral-800">
                {profile.gender === 'MALE'
                  ? t('genderMale')
                  : profile.gender === 'FEMALE'
                    ? t('genderFemale')
                    : profile.gender === 'OTHER'
                      ? t('genderOther')
                      : '—'}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('dateOfBirth')}
              </p>
              <p className="mt-1 text-sm text-neutral-800">
                {profile.dateOfBirth
                  ? new Date(profile.dateOfBirth).toLocaleDateString()
                  : '—'}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('role')}
              </p>
              <div className="mt-1">
                <Badge variant="secondary">{profile.role.code}</Badge>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('lastLoginAt')}
              </p>
              <p className="mt-1 text-sm text-neutral-700">
                {profile.lastLoginAt
                  ? new Date(profile.lastLoginAt).toLocaleString()
                  : '—'}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('createdAt')}
              </p>
              <p className="mt-1 text-sm text-neutral-700">
                {new Date(profile.createdAt).toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
