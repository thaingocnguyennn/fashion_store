'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import type { SupportedLocale } from '@fashion-store/shared';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, apiClient } from '@/lib/api';

function ResetPasswordForm() {
  const t = useTranslations('auth');
  const locale = useLocale() as SupportedLocale;
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError(t('resetInvalidToken'));
      return;
    }

    if (newPassword.length < 6) {
      setError(t('validationPasswordMin'));
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(t('passwordMismatch'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post<{ message: string }>(
        '/auth/reset-password',
        { token, newPassword },
        locale,
      );
      setSuccessMessage(res.message);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(t('connectionError'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl">{t('resetTitle')}</CardTitle>
        <CardDescription>{t('resetSubtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        {!token ? (
          <div className="space-y-4">
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
              {t('resetInvalidToken')}
            </p>
            <Link href={`/${locale}/forgot-password`}>
              <Button className="w-full">{t('forgotTitle')}</Button>
            </Link>
          </div>
        ) : successMessage ? (
          <div className="space-y-4">
            <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {successMessage}
            </p>
            <div className="flex flex-col gap-2">
              <Link href={`/${locale}/login`}>
                <Button className="w-full">{t('goToCustomerLogin')}</Button>
              </Link>
              <Link href={`/${locale}/admin/login`}>
                <Button variant="outline" className="w-full">
                  {t('goToAdminLogin')}
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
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

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">
                {t('confirmNewPassword')} <span className="text-red-500">*</span>
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? t('resetting') : t('resetSubmit')}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 p-4">
      <div className="fixed top-4 right-4 flex items-center gap-2">
        <Link href={`/${locale}`}>
          <Button variant="ghost" size="sm">
            {t('backToStore')}
          </Button>
        </Link>
        <LanguageSwitcher />
      </div>

      <Suspense
        fallback={
          <div className="text-sm text-neutral-500">{tCommon('loading')}</div>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
