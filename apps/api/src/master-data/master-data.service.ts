import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { SupportedLocale } from '@fashion-store/shared';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateCategoryDto,
  CreateColorDto,
  CreateMaterialDto,
  CreateSizeDto,
  UpdateCategoryDto,
  UpdateColorDto,
  UpdateMaterialDto,
  UpdateSizeDto,
} from './dto/master-data.dto';

@Injectable()
export class MasterDataService {
  constructor(private readonly prisma: PrismaService) {}

  // ==================== CATEGORIES ====================

  async findAllCategories(locale?: SupportedLocale) {
    const categories = await this.prisma.category.findMany({
      include: { translations: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return categories.map((cat) => ({
      ...cat,
      localizedName:
        cat.translations.find((t) => t.locale === locale)?.name ??
        cat.translations[0]?.name ??
        '',
    }));
  }

  async createCategory(dto: CreateCategoryDto) {
    return this.prisma.category.create({
      data: {
        parentId: dto.parentId ?? null,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
        translations: {
          create: dto.translations,
        },
      },
      include: { translations: true },
    });
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    const existing = await this.prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Category not found');
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.translations) {
        for (const t of dto.translations) {
          await tx.categoryTranslation.upsert({
            where: { categoryId_locale: { categoryId: id, locale: t.locale } },
            update: { name: t.name, slug: t.slug },
            create: { categoryId: id, locale: t.locale, name: t.name, slug: t.slug },
          });
        }
      }

      return tx.category.update({
        where: { id },
        data: {
          parentId: dto.parentId,
          sortOrder: dto.sortOrder,
          isActive: dto.isActive,
        },
        include: { translations: true },
      });
    });
  }

  async deleteCategory(id: string) {
    const existing = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true, children: true } } },
    });

    if (!existing) {
      throw new NotFoundException('Category not found');
    }
    if (existing._count.products > 0 || existing._count.children > 0) {
      throw new ConflictException(
        'Cannot delete category that has products or subcategories',
      );
    }

    return this.prisma.category.delete({ where: { id } });
  }

  // ==================== COLORS ====================

  async findAllColors(locale?: SupportedLocale) {
    const colors = await this.prisma.color.findMany({
      include: { translations: true },
      orderBy: { code: 'asc' },
    });

    return colors.map((color) => ({
      ...color,
      localizedName:
        color.translations.find((t) => t.locale === locale)?.name ??
        color.translations[0]?.name ??
        color.code,
    }));
  }

  async createColor(dto: CreateColorDto) {
    const code = dto.code.toUpperCase().trim();
    const existing = await this.prisma.color.findUnique({ where: { code } });
    if (existing) {
      throw new ConflictException('Color code already exists');
    }

    return this.prisma.color.create({
      data: {
        code,
        hexCode: dto.hexCode,
        translations: { create: dto.translations },
      },
      include: { translations: true },
    });
  }

  async updateColor(id: string, dto: UpdateColorDto) {
    const existing = await this.prisma.color.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Color not found');
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.translations) {
        for (const t of dto.translations) {
          await tx.colorTranslation.upsert({
            where: { colorId_locale: { colorId: id, locale: t.locale } },
            update: { name: t.name },
            create: { colorId: id, locale: t.locale, name: t.name },
          });
        }
      }

      return tx.color.update({
        where: { id },
        data: { hexCode: dto.hexCode },
        include: { translations: true },
      });
    });
  }

  async deleteColor(id: string) {
    const existing = await this.prisma.color.findUnique({
      where: { id },
      include: { _count: { select: { variants: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Color not found');
    }
    if (existing._count.variants > 0) {
      throw new ConflictException('Cannot delete color used by product variants');
    }

    return this.prisma.color.delete({ where: { id } });
  }

  // ==================== SIZES ====================

  findAllSizes() {
    return this.prisma.size.findMany({
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    });
  }

  async createSize(dto: CreateSizeDto) {
    const code = dto.code.toUpperCase().trim();
    const existing = await this.prisma.size.findUnique({ where: { code } });
    if (existing) {
      throw new ConflictException('Size code already exists');
    }

    return this.prisma.size.create({
      data: {
        code,
        sortOrder: dto.sortOrder ?? 0,
      },
    });
  }

  async updateSize(id: string, dto: UpdateSizeDto) {
    const existing = await this.prisma.size.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Size not found');
    }

    return this.prisma.size.update({
      where: { id },
      data: {
        code: dto.code?.toUpperCase().trim(),
        sortOrder: dto.sortOrder,
      },
    });
  }

  async deleteSize(id: string) {
    const existing = await this.prisma.size.findUnique({
      where: { id },
      include: { _count: { select: { variants: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Size not found');
    }
    if (existing._count.variants > 0) {
      throw new ConflictException('Cannot delete size used by product variants');
    }

    return this.prisma.size.delete({ where: { id } });
  }

  // ==================== MATERIALS ====================

  async findAllMaterials(locale?: SupportedLocale) {
    const materials = await this.prisma.material.findMany({
      include: { translations: true },
      orderBy: { code: 'asc' },
    });

    return materials.map((mat) => ({
      ...mat,
      localizedName:
        mat.translations.find((t) => t.locale === locale)?.name ??
        mat.translations[0]?.name ??
        mat.code,
    }));
  }

  async createMaterial(dto: CreateMaterialDto) {
    const code = dto.code.toUpperCase().trim();
    const existing = await this.prisma.material.findUnique({ where: { code } });
    if (existing) {
      throw new ConflictException('Material code already exists');
    }

    return this.prisma.material.create({
      data: {
        code,
        translations: { create: dto.translations },
      },
      include: { translations: true },
    });
  }

  async updateMaterial(id: string, dto: UpdateMaterialDto) {
    const existing = await this.prisma.material.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Material not found');
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.translations) {
        for (const t of dto.translations) {
          await tx.materialTranslation.upsert({
            where: { materialId_locale: { materialId: id, locale: t.locale } },
            update: { name: t.name },
            create: { materialId: id, locale: t.locale, name: t.name },
          });
        }
      }

      return tx.material.findUnique({
        where: { id },
        include: { translations: true },
      });
    });
  }

  async deleteMaterial(id: string) {
    const existing = await this.prisma.material.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Material not found');
    }
    if (existing._count.products > 0) {
      throw new ConflictException('Cannot delete material used by products');
    }

    return this.prisma.material.delete({ where: { id } });
  }
}
