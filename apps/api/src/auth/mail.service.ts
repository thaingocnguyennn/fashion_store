import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { SupportedLocale } from '@fashion-store/shared';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendPasswordResetEmail(params: {
    to: string;
    fullName: string;
    resetUrl: string;
    locale: SupportedLocale;
  }): Promise<void> {
    const smtpUser = this.configService.get<string>('SMTP_USER')?.trim();
    const smtpPass = this.configService.get<string>('SMTP_PASS')?.trim();
    const smtpHost =
      this.configService.get<string>('SMTP_HOST')?.trim() || 'smtp.gmail.com';
    const smtpPort = Number(this.configService.get<string>('SMTP_PORT') || 465);
    const smtpFrom =
      this.configService.get<string>('SMTP_FROM')?.trim() ||
      (smtpUser ? `"Atelier Fashion Store" <${smtpUser}>` : 'no-reply@fashionstore.local');

    if (!smtpUser || !smtpPass) {
      this.logger.warn(
        `SMTP_USER / SMTP_PASS is not configured. Password reset link for ${params.to}: ${params.resetUrl}`,
      );
      return;
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const isVi = params.locale === 'vi';
    const subject = isVi
      ? '[Atelier Fashion Store] Đặt lại mật khẩu tài khoản'
      : '[Atelier Fashion Store] Reset your password';

    const html = isVi
      ? `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0E0E0E; background-color: #F7F5F0; border: 1px solid #E4E0D8;">
          <p style="font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: #6F6C65;">ATELIER · FASHION STORE</p>
          <h2 style="font-weight: 500; margin-top: 12px;">Xin chào ${params.fullName},</h2>
          <p style="line-height: 1.6; color: #4A463F;">Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Nhấn vào nút bên dưới để tạo mật khẩu mới (liên kết có hiệu lực trong <strong>30 phút</strong>):</p>
          <p style="margin: 28px 0;">
            <a href="${params.resetUrl}" style="display: inline-block; padding: 12px 28px; background-color: #0E0E0E; color: #F7F5F0; text-decoration: none; border-radius: 999px; font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase;">Đặt lại mật khẩu</a>
          </p>
          <p style="font-size: 12px; color: #6F6C65; line-height: 1.5;">Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này. Mật khẩu của bạn vẫn sẽ được giữ nguyên.</p>
        </div>
      `
      : `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0E0E0E; background-color: #F7F5F0; border: 1px solid #E4E0D8;">
          <p style="font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: #6F6C65;">ATELIER · FASHION STORE</p>
          <h2 style="font-weight: 500; margin-top: 12px;">Hello ${params.fullName},</h2>
          <p style="line-height: 1.6; color: #4A463F;">We received a request to reset the password for your account. Click the button below to choose a new password (this link expires in <strong>30 minutes</strong>):</p>
          <p style="margin: 28px 0;">
            <a href="${params.resetUrl}" style="display: inline-block; padding: 12px 28px; background-color: #0E0E0E; color: #F7F5F0; text-decoration: none; border-radius: 999px; font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase;">Reset Password</a>
          </p>
          <p style="font-size: 12px; color: #6F6C65; line-height: 1.5;">If you did not request a password reset, you can safely ignore this email.</p>
        </div>
      `;

    await transporter.sendMail({
      from: smtpFrom,
      to: params.to,
      subject,
      html,
    });
  }
}
