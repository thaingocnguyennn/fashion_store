'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { EMAIL_REGEX, type SupportedLocale } from '@fashion-store/shared';
import { GoogleSignInButton } from '@/components/google-signin-button';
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
import { ApiError, apiClient, type AuthUser } from '@/lib/api';

export default function CustomerLoginPage() {
  const t = useTranslations('auth');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('error');
    if (
      code === 'google_not_configured' ||
      code === 'google_failed' ||
      code === 'email_not_verified' ||
      code === 'account_locked'
    ) {
      setError(t(`googleErrors.${code}`));
    }
  }, [t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError(t('validationEmail'));
      return;
    }

    if (password.length < 6) {
      setError(t('validationPasswordMin'));
      return;
    }

    setLoading(true);
    try {
      await apiClient.post<{ user: AuthUser }>(
        '/auth/login',
        { email: trimmedEmail, password },
        locale,
      );
      router.push(`/${locale}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(t('connectionError'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 p-4">
      <div className="mb-4 flex w-full max-w-md items-center justify-between">
        <Link
          href={`/${locale}`}
          className="text-sm font-medium text-neutral-600 hover:text-neutral-900"
        >
          ← {t('backToStore')}
        </Link>
        <LanguageSwitcher />
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t('customerLoginTitle')}</CardTitle>
          <CardDescription>{t('customerLoginSubtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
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

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">
                  {t('password')} <span className="text-red-500">*</span>
                </Label>
                <Link
                  href={`/${locale}/forgot-password`}
                  className="text-xs text-neutral-600 underline hover:text-neutral-900"
                >
                  {t('forgotPasswordLink')}
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t('signingIn') : t('signIn')}
            </Button>

            <GoogleSignInButton locale={locale} target="store" />

            <p className="text-center text-sm text-neutral-500">
              {t('noAccount')}{' '}
              <Link
                href={`/${locale}/register`}
                className="font-medium text-neutral-900 underline"
              >
                {t('signUp')}
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
