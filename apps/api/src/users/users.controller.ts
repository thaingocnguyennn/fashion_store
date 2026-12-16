import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { PERMISSIONS, type SupportedLocale } from '@fashion-store/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentLocale } from '../common/decorators/current-locale.decorator';
import { CreateUserDto, QueryUsersDto, UpdateUserDto } from './dto/user.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.USER_READ)
  findAll(@Query() query: QueryUsersDto) {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.USER_READ)
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  create(
    @Body() dto: CreateUserDto,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.usersService.create(dto, locale);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.usersService.update(id, dto, locale);
  }
}
