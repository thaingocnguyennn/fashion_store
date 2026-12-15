import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { ROLE_CODES, type PermissionCode } from '@fashion-store/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { AuthUser, JwtPayload } from './types/auth-user.type';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: LoginDto) {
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

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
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

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email already exists');
    }

    const customerRole = await this.prisma.role.findUnique({
      where: { code: ROLE_CODES.CUSTOMER },
    });
    if (!customerRole) {
      throw new NotFoundException('Customer role is not configured');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: dto.fullName.trim(),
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
