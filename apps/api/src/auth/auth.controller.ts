import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import * as crypto from 'crypto';
import type { Request, Response } from 'express';
import { ROLE_CODES, type SupportedLocale } from '@fashion-store/shared';
import { CurrentLocale } from '../common/decorators/current-locale.decorator';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/password-reset.dto';
import { ChangePasswordDto, UpdateProfileDto } from './dto/profile.dto';
import { RegisterDto } from './dto/register.dto';
import type { AuthUser } from './types/auth-user.type';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @CurrentLocale() locale: SupportedLocale,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, accessToken, refreshToken } = await this.authService.login(
      dto,
      locale,
    );

    this.setAuthCookies(res, accessToken, refreshToken);

    return { user, accessToken };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() dto: RegisterDto,
    @CurrentLocale() locale: SupportedLocale,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, accessToken, refreshToken } =
      await this.authService.register(dto, locale);

    this.setAuthCookies(res, accessToken, refreshToken);

    return { user, accessToken };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = req.cookies?.refresh_token as string;
    const { accessToken, refreshToken } = await this.authService.refresh(token);

    this.setAuthCookies(res, accessToken, refreshToken);

    return { accessToken };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response) {
    const isProd = process.env.NODE_ENV === 'production';
    const cookieOptions = {
      httpOnly: true,
      sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
      secure: isProd,
    };
    res.clearCookie('access_token', cookieOptions);
    res.clearCookie('refresh_token', cookieOptions);
    return { message: 'Logged out' };
  }

  @Get('me')
  getMe(@CurrentUser() user: AuthUser) {
    return { user };
  }

  @Get('profile')
  getProfile(@CurrentUser('id') userId: string) {
    return this.authService.getProfile(userId);
  }

  @Patch('profile')
  updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(userId, dto);
  }

  @Patch('change-password')
  changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.authService.changePassword(userId, dto, locale);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(
    @Body() dto: ForgotPasswordDto,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.authService.forgotPassword(dto, locale);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(
    @Body() dto: ResetPasswordDto,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.authService.resetPassword(dto, locale);
  }

  @Public()
  @Get('google')
  googleAuth(
    @Query('locale') localeParam: string | undefined,
    @Query('target') targetParam: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const locale: SupportedLocale = localeParam === 'en' ? 'en' : 'vi';
    const target = targetParam === 'admin' ? 'admin' : 'store';
    const frontendBase = this.getFrontendBaseUrl();
    const loginPath = target === 'admin' ? 'admin/login' : 'login';

    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      return res.redirect(
        `${frontendBase}/${locale}/${loginPath}?error=google_not_configured`,
      );
    }

    const callbackUrl = this.getGoogleCallbackUrl(req);
    const state = this.signOAuthState({
      locale,
      target,
      exp: Date.now() + 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });

    return res.redirect(
      `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    );
  }

  @Public()
  @Get('google/callback')
  async googleAuthCallback(
    @Query('code') code: string | undefined,
    @Query('state') stateParam: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    let locale: SupportedLocale = 'vi';
    let target: 'admin' | 'store' = 'store';
    let isValidState = false;

    if (stateParam) {
      const verified = this.verifyOAuthState(stateParam);
      if (verified) {
        isValidState = true;
        if (verified.locale === 'en') locale = 'en';
        if (verified.target === 'admin') target = 'admin';
      }
    }

    const frontendBase = this.getFrontendBaseUrl();
    const loginPath = target === 'admin' ? 'admin/login' : 'login';

    if (oauthError || !code || !isValidState) {
      return res.redirect(
        `${frontendBase}/${locale}/${loginPath}?error=google_failed`,
      );
    }

    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      return res.redirect(
        `${frontendBase}/${locale}/${loginPath}?error=google_not_configured`,
      );
    }

    try {
      const callbackUrl = this.getGoogleCallbackUrl(req);
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: callbackUrl,
          grant_type: 'authorization_code',
        }),
      });

      if (!tokenRes.ok) {
        return res.redirect(
          `${frontendBase}/${locale}/${loginPath}?error=google_failed`,
        );
      }

      const tokenData = (await tokenRes.json()) as { access_token?: string };
      if (!tokenData.access_token) {
        return res.redirect(
          `${frontendBase}/${locale}/${loginPath}?error=google_failed`,
        );
      }

      const profileRes = await fetch(
        'https://openidconnect.googleapis.com/v1/userinfo',
        {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        },
      );

      if (!profileRes.ok) {
        return res.redirect(
          `${frontendBase}/${locale}/${loginPath}?error=google_failed`,
        );
      }

      const profile = (await profileRes.json()) as {
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
      };

      if (!profile.sub || !profile.email || !profile.email_verified) {
        return res.redirect(
          `${frontendBase}/${locale}/${loginPath}?error=email_not_verified`,
        );
      }

      const { user, accessToken, refreshToken } =
        await this.authService.loginWithGoogle(
          {
            googleId: profile.sub,
            email: profile.email,
            fullName: profile.name || profile.email.split('@')[0],
          },
          locale,
        );

      if (target === 'admin' && user.roleCode === ROLE_CODES.CUSTOMER) {
        return res.redirect(
          `${frontendBase}/${locale}/admin/login?error=admin_only`,
        );
      }

      this.setAuthCookies(res, accessToken, refreshToken);
      return res.redirect(
        `${frontendBase}/${locale}${target === 'admin' ? '/admin' : ''}`,
      );
    } catch (err) {
      if (err instanceof ForbiddenException) {
        return res.redirect(
          `${frontendBase}/${locale}/${loginPath}?error=account_locked`,
        );
      }
      return res.redirect(
        `${frontendBase}/${locale}/${loginPath}?error=google_failed`,
      );
    }
  }

  private getOAuthStateSecret(): string {
    return (
      process.env.JWT_ACCESS_SECRET?.trim() ||
      'fashion-store-dev-oauth-state-secret'
    );
  }

  private signOAuthState(payload: {
    locale: SupportedLocale;
    target: 'admin' | 'store';
    exp: number;
  }): string {
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const sig = crypto
      .createHmac('sha256', this.getOAuthStateSecret())
      .update(encoded)
      .digest('base64url');
    return `${encoded}.${sig}`;
  }

  private verifyOAuthState(
    state: string,
  ): { locale: string; target: string; exp: number } | null {
    const parts = state.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', this.getOAuthStateSecret())
      .update(encoded)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }

    try {
      const parsed = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      ) as { locale: string; target: string; exp: number };
      if (!parsed.exp || parsed.exp < Date.now()) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  private getFrontendBaseUrl(): string {
    const raw =
      process.env.FRONTEND_URL?.trim() ||
      process.env.CORS_ORIGIN?.split(',')[0]?.trim() ||
      'http://localhost:3000';
    return raw.replace(/\/$/, '');
  }

  private getGoogleCallbackUrl(req: Request): string {
    const explicit = process.env.GOOGLE_CALLBACK_URL?.trim();
    if (explicit) return explicit;
    const forwardedProto = req.headers['x-forwarded-proto'];
    const proto = Array.isArray(forwardedProto)
      ? forwardedProto[0]
      : forwardedProto?.split(',')[0] || req.protocol || 'http';
    const host = req.get('host') || 'localhost:4000';
    return `${proto}://${host}/api/auth/google/callback`;
  }

  private setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
  ) {
    const isProd = process.env.NODE_ENV === 'production';
    const sameSite = isProd ? 'none' : 'lax';

    res.cookie('access_token', accessToken, {
      httpOnly: true,
      sameSite,
      secure: isProd,
      maxAge: 15 * 60 * 1000,
    });

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      sameSite,
      secure: isProd,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}
