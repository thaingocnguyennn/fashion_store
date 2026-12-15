import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { LanguageSwitcher } from '@/components/language-switcher';

export default async function HomePage() {
  const t = await getTranslations('home');
  const locale = await getLocale();

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center p-8 text-center">
      <div className="mb-6">
        <LanguageSwitcher />
      </div>
      <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
        {t('title')}
      </h1>
      <p className="mt-3 text-base text-neutral-600">{t('subtitle')}</p>
      <Link
        href={`/${locale}/login`}
        className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-neutral-900 px-6 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
      >
        {t('goToLogin')}
      </Link>
    </main>
  );
}
