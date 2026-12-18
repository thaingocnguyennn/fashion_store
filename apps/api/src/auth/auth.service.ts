import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import {
  ROLE_CODES,
  type PermissionCode,
  type SupportedLocale,
} from '@fashion-store/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { LoginDto } from './dto/login.dto';
import type {
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/password-reset.dto';
import type { ChangePasswordDto, UpdateProfileDto } from './dto/profile.dto';
import type { RegisterDto } from './dto/register.dto';
import { MailService } from './mail.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import type { AuthUser, JwtPayload } from './types/auth-user.type';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
  ) {}

  async login(dto: LoginDto, locale: SupportedLocale = 'vi') {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException(
        locale === 'en'
          ? 'Incorrect email or password. Please check your credentials and try again.'
          : 'Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.',
      );
    }

    if (!user.passwordHash) {
      throw new UnauthorizedException(
        locale === 'en'
          ? 'This account uses Google Sign-In. Please sign in with Google or use Forgot Password to set a password.'
          : 'Tài khoản này đăng nhập bằng Google. Vui lòng chọn Đăng nhập với Google hoặc dùng Quên mật khẩu để tạo mật khẩu.',
      );
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException(
        locale === 'en'
          ? 'Incorrect email or password. Please check your credentials and try again.'
          : 'Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.',
      );
    }

    if (!user.isActive) {
      throw new ForbiddenException(
        locale === 'en'
          ? 'Your account has been disabled. Please contact an administrator for more information.'
          : 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên để biết thêm thông tin.',
      );
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roleCode: user.role.code,
      permissions: user.role.permissions.map(
        (rp) => rp.permission.code as PermissionCode,
      ),
    };

    const tokens = await this.issueTokens({
      sub: user.id,
      email: user.email,
      roleCode: user.role.code,
    });

    return { user: authUser, ...tokens };
  }

  async register(dto: RegisterDto, locale: SupportedLocale = 'vi') {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException(
        locale === 'en'
          ? 'This email is already registered. Please use a different email.'
          : 'Email này đã được sử dụng. Vui lòng chọn email khác.',
      );
    }

    const customerRole = await this.prisma.role.upsert({
      where: { code: ROLE_CODES.CUSTOMER },
      update: {},
      create: {
        code: ROLE_CODES.CUSTOMER,
        name: 'Customer',
        description: 'Storefront customer account',
      },
    });

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: dto.fullName.trim(),
        phone: dto.phone.trim(),
        lastLoginAt: new Date(),
        roleId: customerRole.id,
        isActive: true,
      },
    });

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roleCode: customerRole.code,
      permissions: [],
    };

    const tokens = await this.issueTokens({
      sub: user.id,
      email: user.email,
      roleCode: customerRole.code,
    });

    return { user: authUser, ...tokens };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        gender: true,
        phone: true,
        dateOfBirth: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        role: {
          select: { code: true, name: true },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        fullName: dto.fullName.trim(),
        phone: dto.phone.trim(),
        gender: dto.gender ?? null,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        gender: true,
        phone: true,
        dateOfBirth: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        role: {
          select: { code: true, name: true },
        },
      },
    });

    JwtStrategy.invalidateUser(userId);
    return updated;
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
    locale: SupportedLocale = 'vi',
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.passwordHash) {
      throw new BadRequestException(
        locale === 'en'
          ? 'This account was created with Google. Please use Forgot Password to set a password.'
          : 'Tài khoản này được tạo qua Google. Vui lòng dùng tính năng Quên mật khẩu để đặt mật khẩu mới.',
      );
    }

    const isCurrentValid = await bcrypt.compare(
      dto.currentPassword,
      user.passwordHash,
    );
    if (!isCurrentValid) {
      throw new BadRequestException(
        locale === 'en'
          ? 'Current password is incorrect.'
          : 'Mật khẩu hiện tại không chính xác.',
      );
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        locale === 'en'
          ? 'New password must be different from current password.'
          : 'Mật khẩu mới phải khác mật khẩu hiện tại.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    return {
      message:
        locale === 'en'
          ? 'Password changed successfully.'
          : 'Đổi mật khẩu thành công.',
    };
  }

  async forgotPassword(
    dto: ForgotPasswordDto,
    locale: SupportedLocale = 'vi',
  ) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email } });

    const genericResponse = {
      message:
        locale === 'en'
          ? 'If an active account exists with that email, we have sent a password reset link.'
          : 'Nếu email tồn tại và đang hoạt động, chúng tôi đã gửi liên kết đặt lại mật khẩu.',
    };

    if (!user || !user.isActive) {
      return genericResponse;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await this.prisma.$transaction([
      this.prisma.passwordResetToken.deleteMany({
        where: { userId: user.id, usedAt: null },
      }),
      this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    const frontendBase =
      this.configService.get<string>('FRONTEND_URL')?.trim() ||
      this.configService
        .get<string>('CORS_ORIGIN')
        ?.split(',')[0]
        ?.trim() ||
      'http://localhost:3000';

    const resetUrl = `${frontendBase.replace(/\/$/, '')}/${locale}/reset-password?token=${rawToken}`;

    await this.mailService.sendPasswordResetEmail({
      to: user.email,
      fullName: user.fullName,
      resetUrl,
      locale,
    });

    return genericResponse;
  }

  async resetPassword(
    dto: ResetPasswordDto,
    locale: SupportedLocale = 'vi',
  ) {
    const tokenHash = crypto
      .createHash('sha256')
      .update(dto.token.trim())
      .digest('hex');

    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (
      !record ||
      record.usedAt !== null ||
      record.expiresAt < new Date() ||
      !record.user.isActive
    ) {
      throw new BadRequestException(
        locale === 'en'
          ? 'The password reset link is invalid or has expired.'
          : 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);

    JwtStrategy.invalidateUser(record.userId);

    return {
      message:
        locale === 'en'
          ? 'Your password has been reset successfully. You can now sign in.'
          : 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay bây giờ.',
    };
  }

  async loginWithGoogle(
    params: { googleId: string; email: string; fullName: string },
    locale: SupportedLocale = 'vi',
  ) {
    const email = params.email.toLowerCase().trim();
    const roleInclude = {
      role: {
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      },
    } as const;

    let user = await this.prisma.user.findUnique({
      where: { googleId: params.googleId },
      include: roleInclude,
    });

    if (user) {
      if (!user.isActive) {
        throw new ForbiddenException(
          locale === 'en'
            ? 'Your account has been disabled.'
            : 'Tài khoản của bạn đã bị khóa.',
        );
      }
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
        include: roleInclude,
      });
    } else {
      const existingByEmail = await this.prisma.user.findUnique({
        where: { email },
        include: roleInclude,
      });

      if (existingByEmail) {
        if (!existingByEmail.isActive) {
          throw new ForbiddenException(
            locale === 'en'
              ? 'Your account has been disabled.'
              : 'Tài khoản của bạn đã bị khóa.',
          );
        }

        // Link existing email/password account with this Google account
        user = await this.prisma.user.update({
          where: { id: existingByEmail.id },
          data: {
            googleId: params.googleId,
            lastLoginAt: new Date(),
          },
          include: roleInclude,
        });
      } else {
        const customerRole = await this.prisma.role.upsert({
          where: { code: ROLE_CODES.CUSTOMER },
          update: {},
          create: {
            code: ROLE_CODES.CUSTOMER,
            name: 'Customer',
            description: 'Storefront customer account',
          },
        });

        user = await this.prisma.user.create({
          data: {
            email,
            googleId: params.googleId,
            passwordHash: null,
            fullName: params.fullName.trim() || email.split('@')[0],
            roleId: customerRole.id,
            isActive: true,
            lastLoginAt: new Date(),
          },
          include: roleInclude,
        });
      }
    }

    const permissions = user.role.permissions.map(
      (rp) => rp.permission.code as PermissionCode,
    );

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roleCode: user.role.code as AuthUser['roleCode'],
      permissions,
    };

    const tokens = await this.issueTokens({
      sub: user.id,
      email: user.email,
      roleCode: user.role.code,
    });

    return {
      user: authUser,
      ...tokens,
    };
  }

  async refresh(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.getSecret('JWT_REFRESH_SECRET', 'fashion-store-dev-refresh-secret-change-in-prod'),
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: { role: true },
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('Account is inactive');
      }

      return this.issueTokens({
        sub: user.id,
        email: user.email,
        roleCode: user.role.code,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  private getSecret(key: string, devFallback: string): string {
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    if (isProd) {
      return this.configService.getOrThrow<string>(key);
    }
    return this.configService.get<string>(key) || devFallback;
  }

  private async issueTokens(payload: JwtPayload) {
    const accessSecret = this.getSecret(
      'JWT_ACCESS_SECRET',
      'fashion-store-dev-access-secret-change-in-prod',
    );
    const refreshSecret = this.getSecret(
      'JWT_REFRESH_SECRET',
      'fashion-store-dev-refresh-secret-change-in-prod',
    );

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: accessSecret,
        expiresIn: '15m',
      }),
      this.jwtService.signAsync(payload, {
        secret: refreshSecret,
        expiresIn: '7d',
      }),
    ]);

    return { accessToken, refreshToken };
  }
}
