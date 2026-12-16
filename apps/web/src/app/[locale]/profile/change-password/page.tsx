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

export default function ChangePasswordPage() {
  const t = useTranslations('profile');
  const tAuth = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get('/auth/me', locale)
      .then(() => setCheckingAuth(false))
      .catch(() => router.replace(`/${locale}/login`));
  }, [locale, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError(t('currentPasswordRequired'));
      return;
    }

    if (newPassword.length < 6) {
      setError(t('newPasswordMin'));
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError(t('passwordMismatch'));
      return;
    }

    setSaving(true);
    try {
      const res = await apiClient.patch<{ message: string }>(
        '/auth/change-password',
        { currentPassword, newPassword },
        locale,
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setSuccess(res.message);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : tAuth('connectionError'),
      );
    } finally {
      setSaving(false);
    }
  };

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
            <CardTitle>{t('changePasswordTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="currentPassword">
                  {t('currentPassword')} <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="newPassword">
                  {t('newPassword')} <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="confirmNewPassword">
                  {t('confirmNewPassword')}{' '}
                  <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="confirmNewPassword"
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  required
                />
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
                  {saving ? tCommon('saving') : t('changePasswordBtn')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
