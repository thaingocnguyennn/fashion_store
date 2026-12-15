import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { PermissionCode } from '@fashion-store/shared';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser, JwtPayload } from '../types/auth-user.type';

const CACHE_TTL_MS = 30_000;

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly userCache = new Map<
    string,
    { user: AuthUser; expiresAt: number }
  >();

  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const isProd = configService.get<string>('NODE_ENV') === 'production';
    const accessSecret = isProd
      ? configService.getOrThrow<string>('JWT_ACCESS_SECRET')
      : configService.get<string>('JWT_ACCESS_SECRET') ||
        'fashion-store-dev-access-secret-change-in-prod';

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => request?.cookies?.access_token ?? null,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: accessSecret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const cached = this.userCache.get(payload.sub);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.user;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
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
      this.userCache.delete(payload.sub);
      throw new UnauthorizedException('Account is inactive or does not exist');
    }

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roleCode: user.role.code,
      permissions: user.role.permissions.map(
        (rp) => rp.permission.code as PermissionCode,
      ),
    };

    this.userCache.set(payload.sub, {
      user: authUser,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return authUser;
  }
}
