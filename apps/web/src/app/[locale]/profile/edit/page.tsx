'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, apiClient } from '@/lib/api';

interface UserProfile {
  fullName: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  phone?: string | null;
  dateOfBirth?: string | null;
}

export default function EditProfilePage() {
  const t = useTranslations('profile');
  const tAuth = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<UserProfile>('/auth/profile', locale)
      .then((data) => {
        setFullName(data.fullName);
        setPhone(data.phone ?? '');
        setGender(data.gender ?? '');
        setDateOfBirth(data.dateOfBirth ? data.dateOfBirth.slice(0, 10) : '');
      })
      .catch(() => {
        router.replace(`/${locale}/login`);
      })
      .finally(() => setLoading(false));
  }, [locale, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    const phoneRegex = /^[0-9+\s().-]{8,20}$/;

    if (trimmedName.length < 2) {
      setError(tAuth('validationFullName'));
      return;
    }

    if (!trimmedPhone) {
      setError(tAuth('validationPhoneRequired'));
      return;
    }

    if (!phoneRegex.test(trimmedPhone)) {
      setError(tAuth('validationPhoneInvalid'));
      return;
    }

    setSaving(true);
    try {
      await apiClient.patch(
        '/auth/profile',
        {
          fullName: trimmedName,
          phone: trimmedPhone,
          gender: gender || null,
          dateOfBirth: dateOfBirth || null,
        },
        locale,
      );
      setSuccess(t('profileUpdated'));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : tAuth('connectionError'),
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">
        {tCommon('loading')}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4 sm:px-6">
          <Link href={`/${locale}/profile`}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
              {t('backToProfile')}
            </Button>
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('editProfileBtn')}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="fullName">
                  {t('fullName')} <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="phone">
                  {t('phone')} <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="gender">{t('gender')}</Label>
                  <select
                    id="gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">—</option>
                    <option value="MALE">{t('genderMale')}</option>
                    <option value="FEMALE">{t('genderFemale')}</option>
                    <option value="OTHER">{t('genderOther')}</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="dateOfBirth">{t('dateOfBirth')}</Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                  {error}
                </p>
              )}
              {success && (
                <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                  {success}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <Link href={`/${locale}/profile`}>
                  <Button type="button" variant="outline">
                    {tCommon('cancel')}
                  </Button>
                </Link>
                <Button type="submit" disabled={saving}>
                  {saving ? tCommon('saving') : t('saveProfile')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
