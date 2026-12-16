import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import type { Prisma } from '@prisma/client';
import type { SupportedLocale } from '@fashion-store/shared';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateUserDto,
  QueryUsersDto,
  UpdateUserDto,
} from './dto/user.dto';

const USER_LIST_SELECT = {
  id: true,
  email: true,
  fullName: true,
  gender: true,
  phone: true,
  dateOfBirth: true,
  lastLoginAt: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  role: {
    select: {
      id: true,
      code: true,
      name: true,
    },
  },
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryUsersDto = {}) {
    const search = query.search?.trim();
    const where: Prisma.UserWhereInput = {
      ...(query.roleId ? { roleId: query.roleId } : {}),
      ...(query.isActive === 'true'
        ? { isActive: true }
        : query.isActive === 'false'
          ? { isActive: false }
          : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return this.prisma.user.findMany({
      where,
      select: USER_LIST_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        ...USER_LIST_SELECT,
        role: {
          select: {
            id: true,
            code: true,
            name: true,
            description: true,
            permissions: {
              select: {
                permission: {
                  select: {
                    id: true,
                    code: true,
                    module: true,
                    description: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async create(dto: CreateUserDto, locale: SupportedLocale = 'vi') {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException(
        locale === 'en'
          ? 'Email already exists.'
          : 'Email này đã được sử dụng.',
      );
    }

    const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } });
    if (!role) {
      throw new NotFoundException(
        locale === 'en' ? 'Role not found.' : 'Không tìm thấy vai trò.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    return this.prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: dto.fullName.trim(),
        gender: dto.gender ?? null,
        phone: dto.phone.trim(),
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
        roleId: dto.roleId,
        isActive: dto.isActive ?? true,
      },
      select: USER_LIST_SELECT,
    });
  }

  async update(
    id: string,
    dto: UpdateUserDto,
    locale: SupportedLocale = 'vi',
  ) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException(
        locale === 'en' ? 'User not found.' : 'Không tìm thấy người dùng.',
      );
    }

    if (dto.roleId) {
      const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } });
      if (!role) {
        throw new NotFoundException(
          locale === 'en' ? 'Role not found.' : 'Không tìm thấy vai trò.',
        );
      }
    }

    const passwordHash = dto.password
      ? await bcrypt.hash(dto.password, 10)
      : undefined;

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        fullName: dto.fullName?.trim(),
        gender: dto.gender,
        phone: dto.phone !== undefined ? dto.phone?.trim() || null : undefined,
        dateOfBirth:
          dto.dateOfBirth !== undefined
            ? dto.dateOfBirth
              ? new Date(dto.dateOfBirth)
              : null
            : undefined,
        roleId: dto.roleId,
        isActive: dto.isActive,
        ...(passwordHash ? { passwordHash } : {}),
      },
      select: USER_LIST_SELECT,
    });

    JwtStrategy.invalidateUser(id);
    return updated;
  }
}
