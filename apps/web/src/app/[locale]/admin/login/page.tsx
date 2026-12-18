'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { ROLE_CODES, type SupportedLocale } from '@fashion-store/shared';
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

export default function AdminLoginPage() {
  const t = useTranslations('auth');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const [email, setEmail] = useState('admin@fashionstore.local');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('error');
    if (
      code === 'google_not_configured' ||
      code === 'google_failed' ||
      code === 'email_not_verified' ||
      code === 'account_locked' ||
      code === 'admin_only'
    ) {
      setError(t(`googleErrors.${code}`));
    }
  }, [t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await apiClient.post<{ user: AuthUser }>(
        '/auth/login',
        { email, password },
        locale,
      );

      if (res.user.roleCode === ROLE_CODES.CUSTOMER) {
        await apiClient.post('/auth/logout', undefined, locale).catch(() => {});
        setError(t('adminOnlyError'));
        return;
      }

      sessionStorage.setItem(
        'fashion_store_admin_user',
        JSON.stringify(res.user),
      );
      router.push(`/${locale}/admin`);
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
      <div className="mb-4 flex w-full max-w-md justify-end">
        <LanguageSwitcher />
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t('loginTitle')}</CardTitle>
          <CardDescription>{t('loginSubtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t('email')}</Label>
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
                <Label htmlFor="password">{t('password')}</Label>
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

            <GoogleSignInButton locale={locale} target="admin" />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
