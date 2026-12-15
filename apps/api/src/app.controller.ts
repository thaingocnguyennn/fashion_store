import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { SUPPORTED_LOCALES } from '@fashion-store/shared';
import { Public } from './auth/decorators/public.decorator';
import { PrismaService } from './prisma/prisma.service';

@Controller('health')
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  async getHealth() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ok',
        database: 'connected',
        supportedLocales: SUPPORTED_LOCALES,
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException('Database connection failed');
    }
  }
}
