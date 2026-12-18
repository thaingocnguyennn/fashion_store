'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, ArrowUpRight, Clock, Mail, MapPin } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { CartButton } from '@/components/cart-button';
import { LanguageSwitcher } from '@/components/language-switcher';

export default function AboutUsPage() {
  const t = useTranslations('about');
  const tStore = useTranslations('storefront');
  const locale = useLocale() as SupportedLocale;

  const pillars = [
    {
      index: t('pillar1Index'),
      title: t('pillar1Title'),
      desc: t('pillar1Desc'),
    },
    {
      index: t('pillar2Index'),
      title: t('pillar2Title'),
      desc: t('pillar2Desc'),
    },
    {
      index: t('pillar3Index'),
      title: t('pillar3Title'),
      desc: t('pillar3Desc'),
    },
  ];

  const stats = [
    { label: t('stat1Label'), value: t('stat1Value') },
    { label: t('stat2Label'), value: t('stat2Value') },
    { label: t('stat3Label'), value: t('stat3Value') },
  ];

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#0E0E0E]">
      {/* Sticky Minimalist Header */}
      <header className="sticky top-0 z-40 border-b border-[#E4E0D8] bg-[#F7F5F0]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Link
            href={`/${locale}`}
            className="font-mono-tech text-xs font-medium tracking-[0.22em] text-[#0E0E0E] uppercase"
          >
            {tStore('brandName')}
          </Link>

          <nav className="hidden items-center gap-8 text-xs font-medium uppercase tracking-[0.16em] text-[#6F6C65] md:flex">
            <Link
              href={`/${locale}#collection`}
              className="transition-colors hover:text-[#0E0E0E]"
            >
              {tStore('collectionHeading')}
            </Link>
            <Link
              href={`/${locale}/about`}
              className="border-b border-[#0E0E0E] pb-0.5 text-[#0E0E0E]"
            >
              {tStore('aboutNav')}
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <CartButton />
            <Link
              href={`/${locale}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D8D3C8] px-3 text-xs font-medium text-[#0E0E0E] transition-colors hover:border-[#0E0E0E] hover:bg-white md:hidden"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="mx-auto max-w-7xl border-b border-[#E4E0D8] px-4 py-14 sm:px-8 lg:py-24">
        <div className="flex items-center gap-3">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#6F6C65]">
            {t('badge')}
          </span>
          <span className="h-px flex-1 bg-[#E4E0D8]" />
        </div>

        <h1 className="font-editorial mt-8 max-w-4xl text-5xl leading-[1.03] font-normal tracking-tight text-[#0E0E0E] sm:text-7xl lg:text-[5.5rem]">
          {t('heroTitle')}{' '}
          <span className="italic text-[#4A463F]">{t('heroTitleItalic')}</span>
        </h1>

        <p className="mt-8 max-w-2xl text-base leading-relaxed text-[#5C5852] sm:text-lg">
          {t('heroSubtitle')}
        </p>
      </section>

      {/* Story + Visual Split */}
      <section className="mx-auto grid max-w-7xl gap-12 border-b border-[#E4E0D8] px-4 py-16 sm:px-8 lg:grid-cols-12 lg:items-center lg:py-24">
        <div className="grid grid-cols-2 gap-4 lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-[#E4E0D8] bg-[#EFECE5]">
            <div className="aspect-[3/4]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/products/linen-shirt-beige.jpg"
                alt="European Linen Craft"
                className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
              />
            </div>
          </div>
          <div className="mt-8 overflow-hidden rounded-2xl border border-[#E4E0D8] bg-[#EFECE5]">
            <div className="aspect-[3/4]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/products/silk-dress-pink.jpg"
                alt="Atelier Tailoring"
                className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
              />
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-6 lg:pl-6">
          <h2 className="font-editorial text-3xl font-normal text-[#0E0E0E] sm:text-5xl">
            {t('storyHeading')}
          </h2>
          <p className="text-sm leading-relaxed text-[#4A463F] sm:text-base">
            {t('storyP1')}
          </p>
          <p className="text-sm leading-relaxed text-[#4A463F] sm:text-base">
            {t('storyP2')}
          </p>

          <div className="grid grid-cols-3 gap-4 border-t border-[#E4E0D8] pt-8">
            {stats.map((stat) => (
              <div key={stat.label}>
                <p className="font-editorial text-2xl font-medium text-[#0E0E0E] sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1 font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#6F6C65]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Three Pillars */}
      <section className="border-b border-[#E4E0D8] bg-[#EFECE5]/60 px-4 py-16 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <h2 className="font-editorial text-3xl font-normal text-[#0E0E0E] sm:text-5xl">
            {t('pillarsTitle')}
          </h2>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {pillars.map((pillar) => (
              <div
                key={pillar.index}
                className="flex flex-col justify-between rounded-2xl border border-[#E4E0D8] bg-[#F7F5F0] p-7 transition-colors hover:border-[#0E0E0E]"
              >
                <div>
                  <span className="font-mono-tech text-xs tracking-[0.2em] text-[#6F6C65]">
                    {pillar.index}
                  </span>
                  <h3 className="font-editorial mt-4 text-2xl font-medium text-[#0E0E0E]">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#5C5852]">
                    {pillar.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Atelier & Showroom Contact */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-8 lg:py-24">
        <div className="grid gap-10 rounded-3xl border border-[#E4E0D8] bg-white/75 p-8 sm:p-12 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-6">
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#6F6C65]">
              {t('atelierIndex')}
            </p>
            <h2 className="font-editorial text-3xl font-normal sm:text-5xl">
              {t('atelierTitle')}
            </h2>
            <div className="pt-2">
              <Link
                href={`/${locale}#collection`}
                className="inline-flex items-center gap-2.5 rounded-full bg-[#0E0E0E] px-7 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F7F5F0] transition-colors hover:bg-[#2A2A2A]"
              >
                {t('ctaExplore')}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="space-y-5 border-t border-[#E4E0D8] pt-6 lg:col-span-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6F6C65]" />
              <div>
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#6F6C65]">
                  {t('addressLabel')}
                </p>
                <p className="mt-0.5 text-sm font-medium">{t('addressValue')}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#6F6C65]" />
              <div>
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#6F6C65]">
                  {t('hoursLabel')}
                </p>
                <p className="mt-0.5 text-sm font-medium">{t('hoursValue')}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#6F6C65]" />
              <div>
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#6F6C65]">
                  {t('contactLabel')}
                </p>
                <p className="mt-0.5 font-mono-tech text-sm font-medium">
                  {t('contactValue')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Minimalist Footer */}
      <footer className="border-t border-[#E4E0D8] px-4 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#6F6C65]">
          <span>{tStore('brandName')}</span>
          <span>{tStore('footerTagline')}</span>
        </div>
      </footer>
    </div>
  );
}
