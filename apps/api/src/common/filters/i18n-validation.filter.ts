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
  'validation.productCodeRequired': {
    vi: 'Vui lòng nhập mã sản phẩm.',
    en: 'Product code is required.',
  },
  'validation.basePriceMin': {
    vi: 'Giá cơ bản phải lớn hơn hoặc bằng 0.',
    en: 'Base price must be greater than or equal to 0.',
  },
  'validation.categoryRequired': {
    vi: 'Vui lòng chọn danh mục.',
    en: 'Category is required.',
  },
  'validation.skuRequired': {
    vi: 'Vui lòng nhập mã SKU cho biến thể.',
    en: 'Variant SKU is required.',
  },
  'validation.stockMin': {
    vi: 'Số lượng tồn kho phải lớn hơn hoặc bằng 0.',
    en: 'Stock quantity must be greater than or equal to 0.',
  },
  'validation.hexColorInvalid': {
    vi: 'Mã màu Hex phải có định dạng #RRGGBB.',
    en: 'Hex color must be in #RRGGBB format.',
  },
  'validation.variantsRequired': {
    vi: 'Vui lòng thêm ít nhất 1 biến thể (Màu × Size).',
    en: 'At least one variant (Color × Size) is required.',
  },
  'validation.productNameRequired': {
    vi: 'Vui lòng nhập tên sản phẩm.',
    en: 'Product name is required.',
  },
  'validation.productSlugRequired': {
    vi: 'Vui lòng nhập slug sản phẩm.',
    en: 'Product slug is required.',
  },
  'validation.customerNameRequired': {
    vi: 'Vui lòng nhập tên người nhận.',
    en: 'Recipient name is required.',
  },
  'validation.shippingAddressRequired': {
    vi: 'Vui lòng nhập địa chỉ giao hàng.',
    en: 'Shipping address is required.',
  },
  'validation.orderItemsRequired': {
    vi: 'Giỏ hàng không được để trống.',
    en: 'Order must contain at least one item.',
  },
  'validation.variantRequired': {
    vi: 'Biến thể sản phẩm không hợp lệ.',
    en: 'Product variant is required.',
  },
  'validation.quantityMin': {
    vi: 'Số lượng mỗi sản phẩm phải lớn hơn hoặc bằng 1.',
    en: 'Item quantity must be at least 1.',
  },
  'validation.orderStatusInvalid': {
    vi: 'Trạng thái đơn hàng không hợp lệ.',
    en: 'Invalid order status.',
  },
  'validation.resetTokenRequired': {
    vi: 'Liên kết đặt lại mật khẩu không hợp lệ.',
    en: 'Password reset token is required.',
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
