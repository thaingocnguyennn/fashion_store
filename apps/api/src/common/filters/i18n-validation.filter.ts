import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { SupportedLocale } from '@fashion-store/shared';
import { resolveLocale } from '../decorators/current-locale.decorator';

const VALIDATION_MESSAGES: Record<string, Record<SupportedLocale, string>> = {
  'validation.fullNameRequired': {
    vi: 'Vui lòng nhập họ và tên.',
    en: 'Full name is required.',
  },
  'validation.fullNameMin': {
    vi: 'Họ và tên phải có ít nhất 2 ký tự.',
    en: 'Full name must be at least 2 characters.',
  },
  'validation.emailRequired': {
    vi: 'Vui lòng nhập email.',
    en: 'Email is required.',
  },
  'validation.emailInvalid': {
    vi: 'Email không đúng định dạng.',
    en: 'Please enter a valid email address.',
  },
  'validation.passwordRequired': {
    vi: 'Vui lòng nhập mật khẩu.',
    en: 'Password is required.',
  },
  'validation.passwordMin': {
    vi: 'Mật khẩu phải có ít nhất 6 ký tự.',
    en: 'Password must be at least 6 characters.',
  },
  'validation.currentPasswordRequired': {
    vi: 'Vui lòng nhập mật khẩu hiện tại.',
    en: 'Current password is required.',
  },
  'validation.newPasswordRequired': {
    vi: 'Vui lòng nhập mật khẩu mới.',
    en: 'New password is required.',
  },
  'validation.phoneRequired': {
    vi: 'Vui lòng nhập số điện thoại.',
    en: 'Phone number is required.',
  },
  'validation.phoneInvalid': {
    vi: 'Số điện thoại không hợp lệ (8–20 ký tự số).',
    en: 'Please enter a valid phone number (8–20 characters).',
  },
  'validation.roleRequired': {
    vi: 'Vui lòng chọn vai trò.',
    en: 'Role is required.',
  },
  'validation.genderInvalid': {
    vi: 'Giới tính không hợp lệ.',
    en: 'Invalid gender value.',
  },
  'validation.dateOfBirthInvalid': {
    vi: 'Ngày sinh không đúng định dạng.',
    en: 'Invalid date of birth.',
  },
};

@Catch(BadRequestException)
export class I18nValidationFilter implements ExceptionFilter {
  catch(exception: BadRequestException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const locale = resolveLocale(request);

    const status = exception.getStatus();
    const body = exception.getResponse() as
      | string
      | { message?: string | string[]; error?: string; statusCode?: number };

    if (typeof body === 'object' && body !== null && body.message) {
      const translate = (msg: string) =>
        VALIDATION_MESSAGES[msg]?.[locale] ?? msg;

      const translatedMessage = Array.isArray(body.message)
        ? body.message.map(translate)
        : translate(body.message);

      response.status(status).json({
        ...body,
        message: translatedMessage,
      });
      return;
    }

    response.status(status).json(body);
  }
}
