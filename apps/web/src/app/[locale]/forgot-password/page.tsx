'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { EMAIL_REGEX, type SupportedLocale } from '@fashion-store/shared';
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

export default function ForgotPasswordPage() {
  const t = useTranslations('auth');
  const locale = useLocale() as SupportedLocale;

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!EMAIL_REGEX.test(email.trim())) {
      setError(t('validationEmail'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post<{ message: string }>(
        '/auth/forgot-password',
        { email: email.trim() },
        locale,
      );
      setSuccessMessage(res.message);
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
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 p-4">
      <div className="fixed top-4 right-4 flex items-center gap-2">
        <Link href={`/${locale}`}>
          <Button variant="ghost" size="sm">
            {t('backToStore')}
          </Button>
        </Link>
        <LanguageSwitcher />
      </div>

      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl">{t('forgotTitle')}</CardTitle>
          <CardDescription>{t('forgotSubtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">
                {t('email')} <span className="text-red-500">*</span>
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {error && (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                {error}
              </p>
            )}

            {successMessage && (
              <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {successMessage}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? t('sendingResetLink') : t('sendResetLink')}
            </Button>

            <div className="flex items-center justify-between pt-2 text-xs text-neutral-600">
              <Link href={`/${locale}/login`} className="underline hover:text-neutral-900">
                {t('goToCustomerLogin')}
              </Link>
              <Link href={`/${locale}/admin/login`} className="underline hover:text-neutral-900">
                {t('goToAdminLogin')}
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
