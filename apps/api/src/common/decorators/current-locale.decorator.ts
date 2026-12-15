import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type SupportedLocale } from '@fashion-store/shared';
import type { Request } from 'express';

export function resolveLocale(req: Request): SupportedLocale {
  const queryLang = typeof req.query?.lang === 'string' ? req.query.lang.toLowerCase() : '';
  if (SUPPORTED_LOCALES.includes(queryLang as SupportedLocale)) {
    return queryLang as SupportedLocale;
  }

  const acceptLanguage = req.headers['accept-language']?.toLowerCase() || '';
  if (acceptLanguage.startsWith('en')) {
    return 'en';
  }
  if (acceptLanguage.startsWith('vi')) {
    return 'vi';
  }

  return DEFAULT_LOCALE;
}

export const CurrentLocale = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): SupportedLocale => {
    const request = ctx.switchToHttp().getRequest<Request>();
    return resolveLocale(request);
  },
);
