import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  PERMISSIONS,
  ROLE_CODES,
  type SupportedLocale,
} from '@fashion-store/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OptionalAuth } from '../auth/decorators/optional-auth.decorator';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import type { AuthUser } from '../auth/types/auth-user.type';
import { CurrentLocale } from '../common/decorators/current-locale.decorator';
import {
  CreateOrderDto,
  ListOrdersQueryDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @OptionalAuth()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post()
  create(
    @Body() dto: CreateOrderDto,
    @CurrentUser() user: AuthUser | null,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.ordersService.create(dto, user?.id ?? null, locale);
  }

  @Get('my')
  findMyOrders(@CurrentUser() user: AuthUser) {
    return this.ordersService.findMyOrders(user.id);
  }

  @Get('my/:id')
  findMyOrderById(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.ordersService.findMyOrderById(user.id, id, locale);
  }

  @Patch('my/:id/cancel')
  cancelMyOrder(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.ordersService.cancelMyOrder(user.id, id, locale);
  }

  @Get('admin/stats')
  getAdminStats(
    @CurrentUser() user: AuthUser,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    if (user.roleCode === ROLE_CODES.CUSTOMER) {
      throw new ForbiddenException('Admin access required.');
    }
    return this.ordersService.getAdminStats(locale);
  }

  @RequirePermissions(PERMISSIONS.ORDER_READ)
  @Get('admin')
  findAllAdmin(@Query() query: ListOrdersQueryDto) {
    return this.ordersService.findAllAdmin(query);
  }

  @RequirePermissions(PERMISSIONS.ORDER_READ)
  @Get('admin/:id')
  findOneAdmin(
    @Param('id') id: string,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.ordersService.findOneAdmin(id, locale);
  }

  @RequirePermissions(PERMISSIONS.ORDER_MANAGE)
  @Patch('admin/:id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.ordersService.updateStatus(id, dto, locale);
  }
}
