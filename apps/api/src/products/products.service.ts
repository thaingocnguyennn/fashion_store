import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { SupportedLocale } from '@fashion-store/shared';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateProductDto,
  QueryProductsDto,
  UpdateProductDto,
} from './dto/product.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryProductsDto, locale: SupportedLocale) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { code: { contains: query.search, mode: 'insensitive' } },
              {
                translations: {
                  some: {
                    name: { contains: query.search, mode: 'insensitive' },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          translations: true,
          category: { include: { translations: true } },
          variants: {
            include: {
              color: { include: { translations: true } },
              size: true,
            },
          },
          images: { orderBy: { sortOrder: 'asc' } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items: items.map((product) => this.formatProduct(product, locale)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, locale: SupportedLocale) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        translations: true,
        category: { include: { translations: true } },
        variants: {
          include: {
            color: { include: { translations: true } },
            size: true,
          },
          orderBy: [{ color: { code: 'asc' } }, { size: { sortOrder: 'asc' } }],
        },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.formatProduct(product, locale);
  }

  async create(dto: CreateProductDto, locale: SupportedLocale) {
    const code = dto.code.toUpperCase().trim();
    const existing = await this.prisma.product.findUnique({ where: { code } });
    if (existing) {
      throw new ConflictException('Product code already exists');
    }

    const created = await this.prisma.product.create({
      data: {
        code,
        basePrice: dto.basePrice,
        status: dto.status ?? 'DRAFT',
        categoryId: dto.categoryId,
        translations: {
          create: dto.translations,
        },
        variants: {
          create: dto.variants.map((v) => ({
            colorId: v.colorId,
            sizeId: v.sizeId,
            sku: v.sku.toUpperCase().trim(),
            stock: v.stock,
            price: v.price ?? null,
            compareAtPrice: v.compareAtPrice ?? null,
            isActive: v.isActive ?? true,
          })),
        },
        ...(dto.images && dto.images.length > 0
          ? {
              images: {
                create: dto.images,
              },
            }
          : {}),
      },
      include: {
        translations: true,
        category: { include: { translations: true } },
        variants: {
          include: {
            color: { include: { translations: true } },
            size: true,
          },
        },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });

    return this.formatProduct(created, locale);
  }

  async update(id: string, dto: UpdateProductDto, locale: SupportedLocale) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.translations) {
        for (const t of dto.translations) {
          await tx.productTranslation.upsert({
            where: { productId_locale: { productId: id, locale: t.locale } },
            update: {
              name: t.name,
              slug: t.slug,
              description: t.description,
              material: t.material,
            },
            create: {
              productId: id,
              locale: t.locale,
              name: t.name,
              slug: t.slug,
              description: t.description,
              material: t.material,
            },
          });
        }
      }

      if (dto.variants) {
        for (const v of dto.variants) {
          await tx.productVariant.upsert({
            where: {
              productId_colorId_sizeId: {
                productId: id,
                colorId: v.colorId,
                sizeId: v.sizeId,
              },
            },
            update: {
              sku: v.sku.toUpperCase().trim(),
              stock: v.stock,
              price: v.price ?? null,
              compareAtPrice: v.compareAtPrice ?? null,
              isActive: v.isActive ?? true,
            },
            create: {
              productId: id,
              colorId: v.colorId,
              sizeId: v.sizeId,
              sku: v.sku.toUpperCase().trim(),
              stock: v.stock,
              price: v.price ?? null,
              compareAtPrice: v.compareAtPrice ?? null,
              isActive: v.isActive ?? true,
            },
          });
        }
      }

      if (dto.images) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        if (dto.images.length > 0) {
          await tx.productImage.createMany({
            data: dto.images.map((img) => ({
              productId: id,
              url: img.url,
              colorId: img.colorId ?? null,
              isPrimary: img.isPrimary ?? false,
              sortOrder: img.sortOrder ?? 0,
            })),
          });
        }
      }

      return tx.product.update({
        where: { id },
        data: {
          basePrice: dto.basePrice,
          status: dto.status,
          categoryId: dto.categoryId,
        },
        include: {
          translations: true,
          category: { include: { translations: true } },
          variants: {
            include: {
              color: { include: { translations: true } },
              size: true,
            },
          },
          images: { orderBy: { sortOrder: 'asc' } },
        },
      });
    });

    return this.formatProduct(updated, locale);
  }

  async remove(id: string) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    await this.prisma.product.delete({ where: { id } });
    return { deleted: true, id };
  }

  async findAllVariants(search?: string, locale: SupportedLocale = 'vi') {
    const variants = await this.prisma.productVariant.findMany({
      where: search
        ? {
            OR: [
              { sku: { contains: search, mode: 'insensitive' } },
              {
                product: {
                  code: { contains: search, mode: 'insensitive' },
                },
              },
              {
                product: {
                  translations: {
                    some: {
                      name: { contains: search, mode: 'insensitive' },
                    },
                  },
                },
              },
            ],
          }
        : undefined,
      include: {
        product: { include: { translations: true } },
        color: { include: { translations: true } },
        size: true,
      },
      orderBy: [
        { product: { code: 'asc' } },
        { color: { code: 'asc' } },
        { size: { sortOrder: 'asc' } },
      ],
      take: 100,
    });

    return variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      stock: v.stock,
      price: v.price ?? v.product.basePrice,
      isActive: v.isActive,
      productCode: v.product.code,
      productName:
        v.product.translations.find((t) => t.locale === locale)?.name ??
        v.product.translations[0]?.name ??
        v.product.code,
      colorName:
        v.color.translations.find((t) => t.locale === locale)?.name ??
        v.color.translations[0]?.name ??
        v.color.code,
      colorHex: v.color.hexCode,
      sizeCode: v.size.code,
    }));
  }

  async updateVariantStock(variantId: string, stock: number) {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    return this.prisma.productVariant.update({
      where: { id: variantId },
      data: { stock },
    });
  }

  private formatProduct(
    product: Prisma.ProductGetPayload<{
      include: {
        translations: true;
        category: { include: { translations: true } };
        variants: {
          include: {
            color: { include: { translations: true } };
            size: true;
          };
        };
        images: true;
      };
    }>,
    locale: SupportedLocale,
  ) {
    const translation =
      product.translations.find((t) => t.locale === locale) ??
      product.translations[0];
    const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);

    return {
      ...product,
      localizedName: translation?.name ?? product.code,
      totalStock,
    };
  }
}
