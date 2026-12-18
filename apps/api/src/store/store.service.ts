import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { SupportedLocale } from '@fashion-store/shared';
import { PrismaService } from '../prisma/prisma.service';

export interface StoreProductsQuery {
  categoryId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class StoreService {
  constructor(private readonly prisma: PrismaService) {}

  async getCategories(locale: SupportedLocale) {
    const categories = await this.prisma.category.findMany({
      where: { isActive: true },
      include: {
        translations: true,
        _count: {
          select: {
            products: {
              where: { status: 'ACTIVE', deletedAt: null },
            },
          },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return categories.map((cat) => {
      const tr =
        cat.translations.find((t) => t.locale === locale) ?? cat.translations[0];
      return {
        id: cat.id,
        name: tr?.name ?? '',
        slug: tr?.slug ?? '',
        productCount: cat._count.products,
      };
    });
  }

  async getProducts(query: StoreProductsQuery, locale: SupportedLocale) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(48, Math.max(1, Number(query.limit) || 24));
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where: Prisma.ProductWhereInput = {
      status: 'ACTIVE',
      deletedAt: null,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(search
        ? {
            OR: [
              { code: { contains: search, mode: 'insensitive' } },
              {
                translations: {
                  some: {
                    name: { contains: search, mode: 'insensitive' },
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
          material: { include: { translations: true } },
          variants: {
            where: { isActive: true },
            include: {
              color: { include: { translations: true } },
              size: true,
            },
            orderBy: [{ color: { code: 'asc' } }, { size: { sortOrder: 'asc' } }],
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

  async getProductById(id: string, locale: SupportedLocale) {
    const product = await this.prisma.product.findFirst({
      where: {
        id,
        status: 'ACTIVE',
        deletedAt: null,
      },
      include: {
        translations: true,
        category: { include: { translations: true } },
        material: { include: { translations: true } },
        variants: {
          where: { isActive: true },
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
      throw new NotFoundException(
        locale === 'en' ? 'Product not found.' : 'Không tìm thấy sản phẩm.',
      );
    }

    return this.formatProduct(product, locale);
  }

  private formatProduct(
    product: Prisma.ProductGetPayload<{
      include: {
        translations: true;
        category: { include: { translations: true } };
        material: { include: { translations: true } };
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
    const tr =
      product.translations.find((t) => t.locale === locale) ??
      product.translations[0];
    const catTr =
      product.category.translations.find((t) => t.locale === locale) ??
      product.category.translations[0];
    const matTr =
      product.material?.translations.find((t) => t.locale === locale) ??
      product.material?.translations[0];

    const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);

    return {
      id: product.id,
      code: product.code,
      basePrice: product.basePrice,
      name: tr?.name ?? product.code,
      slug: tr?.slug ?? '',
      description: tr?.description ?? null,
      category: {
        id: product.category.id,
        name: catTr?.name ?? '',
        slug: catTr?.slug ?? '',
      },
      material: product.material
        ? {
            id: product.material.id,
            code: product.material.code,
            name: matTr?.name ?? product.material.code,
          }
        : null,
      totalStock,
      images: product.images,
      variants: product.variants.map((v) => {
        const colorTr =
          v.color.translations.find((t) => t.locale === locale) ??
          v.color.translations[0];
        return {
          id: v.id,
          sku: v.sku,
          stock: v.stock,
          price: v.price ?? product.basePrice,
          compareAtPrice: v.compareAtPrice,
          color: {
            id: v.color.id,
            code: v.color.code,
            hexCode: v.color.hexCode,
            name: colorTr?.name ?? v.color.code,
          },
          size: {
            id: v.size.id,
            code: v.size.code,
            sortOrder: v.size.sortOrder,
          },
        };
      }),
    };
  }
}
