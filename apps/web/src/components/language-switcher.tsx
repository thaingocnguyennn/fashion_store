'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import { Globe } from 'lucide-react';
import { SUPPORTED_LOCALES, type SupportedLocale } from '@fashion-store/shared';
import { Button } from './ui/button';

export function LanguageSwitcher() {
  const locale = useLocale() as SupportedLocale;
  const pathname = usePathname();
  const router = useRouter();

  const handleSwitch = (nextLocale: SupportedLocale) => {
    if (nextLocale === locale) return;
    const segments = pathname.split('/');
    if (SUPPORTED_LOCALES.includes(segments[1] as SupportedLocale)) {
      segments[1] = nextLocale;
    } else {
      segments.splice(1, 0, nextLocale);
    }
    router.push(segments.join('/') || `/${nextLocale}`);
  };

  return (
    <div className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white p-0.5">
      <Globe className="ml-2 h-3.5 w-3.5 text-neutral-500" />
      {SUPPORTED_LOCALES.map((loc) => (
        <Button
          key={loc}
          type="button"
          size="sm"
          variant={locale === loc ? 'default' : 'ghost'}
          className="h-7 px-2 uppercase"
          onClick={() => handleSwitch(loc)}
        >
          {loc}
        </Button>
      ))}
    </div>
  );
}
