import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, PaymentMethod, Prisma } from '@prisma/client';
import type { SupportedLocale } from '@fashion-store/shared';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateOrderDto,
  ListOrdersQueryDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';

function generateOrderNumber(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `FS-${yy}${mm}${dd}-${rand}`;
}

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    dto: CreateOrderDto,
    userId: string | null,
    locale: SupportedLocale,
  ) {
    // Merge duplicate variantIds so stock is checked against total quantity
    const mergedMap = new Map<string, number>();
    for (const item of dto.items) {
      mergedMap.set(
        item.variantId,
        (mergedMap.get(item.variantId) ?? 0) + item.quantity,
      );
    }
    const mergedItems = Array.from(mergedMap.entries()).map(
      ([variantId, quantity]) => ({ variantId, quantity }),
    );

    const variantIds = mergedItems.map((i) => i.variantId);

    return this.prisma.$transaction(async (tx) => {
      const variants = await tx.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: {
          product: {
            include: {
              translations: true,
              images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
            },
          },
          color: { include: { translations: true } },
          size: true,
        },
      });

      const variantMap = new Map(variants.map((v) => [v.id, v]));

      let totalAmount = 0;
      const orderItemsData: Prisma.OrderItemCreateWithoutOrderInput[] = [];

      for (const reqItem of mergedItems) {
        const variant = variantMap.get(reqItem.variantId);
        if (
          !variant ||
          !variant.isActive ||
          variant.product.deletedAt !== null ||
          variant.product.status !== 'ACTIVE'
        ) {
          throw new BadRequestException(
            locale === 'vi'
              ? 'Một số sản phẩm trong giỏ hàng hiện không còn khả dụng.'
              : 'Some items in your cart are no longer available.',
          );
        }

        const productTranslation =
          variant.product.translations.find((t) => t.locale === locale) ??
          variant.product.translations[0];
        const productName = productTranslation?.name ?? variant.product.code;

        // Atomic conditional decrement prevents overselling under concurrent checkouts
        const updated = await tx.productVariant.updateMany({
          where: {
            id: variant.id,
            isActive: true,
            stock: { gte: reqItem.quantity },
          },
          data: {
            stock: { decrement: reqItem.quantity },
          },
        });

        if (updated.count !== 1) {
          throw new BadRequestException(
            locale === 'vi'
              ? `Sản phẩm "${productName}" (${variant.size.code}) chỉ còn ${variant.stock} sản phẩm trong kho.`
              : `Insufficient stock for "${productName}" (${variant.size.code}). Available: ${variant.stock}.`,
          );
        }

        const colorTranslation =
          variant.color.translations.find((t) => t.locale === locale) ??
          variant.color.translations[0];
        const colorName = colorTranslation?.name ?? variant.color.code;

        const colorImage = variant.product.images.find(
          (img) => img.colorId === variant.colorId,
        );
        const primaryImage = variant.product.images[0];
        const imageUrl = colorImage?.url ?? primaryImage?.url ?? null;

        const unitPrice = Number(variant.price ?? variant.product.basePrice);
        const subtotal = unitPrice * reqItem.quantity;
        totalAmount += subtotal;

        orderItemsData.push({
          product: { connect: { id: variant.productId } },
          variant: { connect: { id: variant.id } },
          productName,
          sku: variant.sku,
          colorName,
          colorHex: variant.color.hexCode,
          sizeCode: variant.size.code,
          imageUrl,
          unitPrice,
          quantity: reqItem.quantity,
          subtotal,
        });
      }

      const order = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId: userId ?? null,
          customerName: dto.customerName.trim(),
          customerPhone: dto.customerPhone.trim(),
          customerEmail: dto.customerEmail?.trim() || null,
          shippingAddress: dto.shippingAddress.trim(),
          note: dto.note?.trim() || null,
          paymentMethod: PaymentMethod.COD,
          status: OrderStatus.PENDING,
          totalAmount,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: true,
        },
      });

      return order;
    });
  }

  async findMyOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findMyOrderById(
    userId: string,
    id: string,
    locale: SupportedLocale,
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id, userId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException(
        locale === 'vi' ? 'Không tìm thấy đơn hàng.' : 'Order not found.',
      );
    }

    return order;
  }

  async findAllAdmin(query: ListOrdersQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where: Prisma.OrderWhereInput = {};
    if (query.status) {
      where.status = query.status;
    }
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { customerName: { contains: search, mode: 'insensitive' } },
        { customerPhone: { contains: search, mode: 'insensitive' } },
        { customerEmail: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: {
          items: true,
          user: {
            select: { id: true, fullName: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findOneAdmin(id: string, locale: SupportedLocale) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        user: { select: { id: true, fullName: true, email: true } },
      },
    });

    if (!order) {
      throw new NotFoundException(
        locale === 'vi' ? 'Không tìm thấy đơn hàng.' : 'Order not found.',
      );
    }

    return order;
  }

  async updateStatus(
    id: string,
    dto: UpdateOrderStatusDto,
    locale: SupportedLocale,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });

      if (!existing) {
        throw new NotFoundException(
          locale === 'vi' ? 'Không tìm thấy đơn hàng.' : 'Order not found.',
        );
      }

      if (existing.status === dto.status) {
        return existing;
      }

      if (
        existing.status === OrderStatus.CANCELLED ||
        existing.status === OrderStatus.COMPLETED
      ) {
        throw new BadRequestException(
          locale === 'vi'
            ? 'Không thể thay đổi trạng thái của đơn hàng đã hoàn tất hoặc đã hủy.'
            : 'Cannot change status of a completed or cancelled order.',
        );
      }

      // Restore variant stock when cancelling an active order
      if (dto.status === OrderStatus.CANCELLED) {
        for (const item of existing.items) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: { id },
        data: { status: dto.status },
        include: {
          items: true,
          user: { select: { id: true, fullName: true, email: true } },
        },
      });
    });
  }

  async cancelMyOrder(
    userId: string,
    id: string,
    locale: SupportedLocale,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.order.findFirst({
        where: { id, userId },
        include: { items: true },
      });

      if (!existing) {
        throw new NotFoundException(
          locale === 'vi' ? 'Không tìm thấy đơn hàng.' : 'Order not found.',
        );
      }

      if (existing.status !== OrderStatus.PENDING) {
        throw new BadRequestException(
          locale === 'vi'
            ? 'Chỉ có thể hủy đơn hàng khi đang ở trạng thái Chờ xác nhận.'
            : 'Only pending orders can be cancelled.',
        );
      }

      for (const item of existing.items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }

      return tx.order.update({
        where: { id },
        data: { status: OrderStatus.CANCELLED },
        include: { items: true },
      });
    });
  }

  async getAdminStats(locale: SupportedLocale) {
    const [
      activeProductsCount,
      variantAgg,
      orderGroups,
      lowStockVariants,
      recentOrders,
    ] = await Promise.all([
      this.prisma.product.count({
        where: { status: 'ACTIVE', deletedAt: null },
      }),
      this.prisma.productVariant.aggregate({
        where: { isActive: true, product: { deletedAt: null } },
        _count: { _all: true },
        _sum: { stock: true },
      }),
      this.prisma.order.groupBy({
        by: ['status'],
        _count: { _all: true },
        _sum: { totalAmount: true },
      }),
      this.prisma.productVariant.findMany({
        where: {
          isActive: true,
          stock: { lte: 5 },
          product: { deletedAt: null, status: 'ACTIVE' },
        },
        include: {
          product: { include: { translations: true } },
          color: { include: { translations: true } },
          size: true,
        },
        orderBy: [{ stock: 'asc' }, { updatedAt: 'desc' }],
        take: 8,
      }),
      this.prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          status: true,
          totalAmount: true,
          createdAt: true,
        },
      }),
    ]);

    const statusCounts: Record<OrderStatus, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      SHIPPING: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };

    let totalOrders = 0;
    let completedRevenue = 0;
    let pipelineRevenue = 0;

    for (const grp of orderGroups) {
      const count = grp._count._all;
      const amount = Number(grp._sum.totalAmount ?? 0);
      statusCounts[grp.status] = count;
      totalOrders += count;
      if (grp.status === OrderStatus.COMPLETED) {
        completedRevenue += amount;
      }
      if (grp.status !== OrderStatus.CANCELLED) {
        pipelineRevenue += amount;
      }
    }

    return {
      overview: {
        activeProducts: activeProductsCount,
        totalVariants: variantAgg._count._all,
        totalStock: variantAgg._sum.stock ?? 0,
        totalOrders,
        completedRevenue,
        pipelineRevenue,
      },
      statusCounts,
      lowStockVariants: lowStockVariants.map((v) => {
        const pTr =
          v.product.translations.find((t) => t.locale === locale) ??
          v.product.translations[0];
        const cTr =
          v.color.translations.find((t) => t.locale === locale) ??
          v.color.translations[0];
        return {
          id: v.id,
          productId: v.productId,
          productName: pTr?.name ?? v.product.code,
          sku: v.sku,
          colorName: cTr?.name ?? v.color.code,
          colorHex: v.color.hexCode,
          sizeCode: v.size.code,
          stock: v.stock,
        };
      }),
      recentOrders,
    };
  }
}
