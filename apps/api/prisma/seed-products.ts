import { Locale, PrismaClient, ProductStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding sample fashion products...');

  const categories = await prisma.category.findMany({
    include: { translations: true },
  });
  const colors = await prisma.color.findMany();
  const sizes = await prisma.size.findMany();
  const materials = await prisma.material.findMany();

  const getCategoryId = (viSlug: string) =>
    categories.find((c) =>
      c.translations.some((t) => t.locale === Locale.vi && t.slug === viSlug),
    )?.id ?? categories[0]?.id;

  const getColorId = (code: string) =>
    colors.find((c) => c.code === code)?.id;

  const getSizeId = (code: string) =>
    sizes.find((s) => s.code === code)?.id;

  const getMaterialId = (code: string) =>
    materials.find((m) => m.code === code)?.id;

  const products = [
    {
      code: 'FS-POLO-001',
      basePrice: 690000,
      categorySlug: 'ao-polo',
      materialCode: 'COTTON',
      imageUrl: '/products/polo-navy.jpg',
      vi: {
        name: 'Áo Polo Dệt Kim Atelier',
        slug: 'ao-polo',
        description:
          'Thiết kế áo polo dệt kim phom dáng tinh gọn từ sợi cotton hữu cơ thoáng khí, cổ áo đứng phom thanh lịch.',
      },
      en: {
        name: 'Atelier Knit Polo Shirt',
        slug: 'polo-shirts',
        description:
          'Tailored knit polo crafted from breathable organic cotton yarn with an architectural structured collar.',
      },
      variants: [
        { color: 'NVY', size: 'S', stock: 12 },
        { color: 'NVY', size: 'M', stock: 24 },
        { color: 'NVY', size: 'L', stock: 18 },
        { color: 'BLK', size: 'M', stock: 15 },
        { color: 'BLK', size: 'L', stock: 9 },
        { color: 'WHT', size: 'S', stock: 7 },
        { color: 'WHT', size: 'M', stock: 20 },
      ],
    },
    {
      code: 'FS-SHIRT-002',
      basePrice: 850000,
      categorySlug: 'ao-so-mi',
      materialCode: 'LINEN',
      imageUrl: '/products/linen-shirt-beige.jpg',
      vi: {
        name: 'Áo Sơ Mi Linen Phom Rộng',
        slug: 'ao-so-mi',
        description:
          'Chất liệu vải lanh tự nhiên mát nhẹ, đường cắt vai rủ hiện đại phù hợp mặc cả đi làm lẫn dạo phố.',
      },
      en: {
        name: 'Relaxed Linen Oversized Shirt',
        slug: 'shirts',
        description:
          'Cut from pure breathable European flax linen with a relaxed dropped-shoulder silhouette.',
      },
      variants: [
        { color: 'BGE', size: 'S', stock: 14 },
        { color: 'BGE', size: 'M', stock: 22 },
        { color: 'BGE', size: 'L', stock: 16 },
        { color: 'WHT', size: 'M', stock: 19 },
        { color: 'WHT', size: 'L', stock: 11 },
        { color: 'NVY', size: 'M', stock: 8 },
      ],
    },
    {
      code: 'FS-JKT-003',
      basePrice: 2450000,
      categorySlug: 'ao-khoac',
      materialCode: 'WOOL',
      imageUrl: '/products/wool-jacket-black.jpg',
      vi: {
        name: 'Áo Khoác Blazer Len Cấu Trúc',
        slug: 'ao-khoac',
        description:
          'Phom blazer may đo sắc nét với phần vai dựng nhẹ, lớp lót lụa mịn và hai túi nắp tối giản.',
      },
      en: {
        name: 'Architectural Wool Blazer',
        slug: 'jackets',
        description:
          'Sharp tailored blazer crafted in fine virgin wool with clean lapels and minimalist welt pockets.',
      },
      variants: [
        { color: 'BLK', size: 'S', stock: 6 },
        { color: 'BLK', size: 'M', stock: 10 },
        { color: 'BLK', size: 'L', stock: 8 },
        { color: 'GRY', size: 'M', stock: 5 },
        { color: 'GRY', size: 'L', stock: 4 },
      ],
    },
    {
      code: 'FS-TRS-004',
      basePrice: 1190000,
      categorySlug: 'quan-tay',
      materialCode: 'WOOL',
      imageUrl: '/products/trousers-grey.jpg',
      vi: {
        name: 'Quần Tây Ống Suông Xếp Ly',
        slug: 'quan-tay',
        description:
          'Quần tây cạp cao hai ly trước, ống suông rủ tạo hiệu ứng kéo dài đôi chân và chuyển động uyển chuyển.',
      },
      en: {
        name: 'Pleated Wide-Leg Wool Trousers',
        slug: 'trousers',
        description:
          'High-waisted double-pleated trousers with a fluid wide-leg drape and concealed hook closure.',
      },
      variants: [
        { color: 'GRY', size: 'S', stock: 11 },
        { color: 'GRY', size: 'M', stock: 17 },
        { color: 'GRY', size: 'L', stock: 13 },
        { color: 'BLK', size: 'S', stock: 9 },
        { color: 'BLK', size: 'M', stock: 21 },
        { color: 'BGE', size: 'M', stock: 10 },
      ],
    },
    {
      code: 'FS-TEE-005',
      basePrice: 450000,
      categorySlug: 'ao-thun',
      materialCode: 'COTTON',
      imageUrl: '/products/tee-white.jpg',
      vi: {
        name: 'Áo Thun Cotton Dày Dặn Boxy',
        slug: 'ao-thun',
        description:
          'Vải cotton 280gsm dày dặn, bề mặt mịn mượt ít nhăn, phom boxy hiện đại cho phong cách tối giản.',
      },
      en: {
        name: 'Heavyweight Boxy Cotton Tee',
        slug: 't-shirts',
        description:
          '280gsm organic heavyweight jersey t-shirt featuring a clean boxy cut and ribbed crew neckline.',
      },
      variants: [
        { color: 'WHT', size: 'XS', stock: 15 },
        { color: 'WHT', size: 'S', stock: 28 },
        { color: 'WHT', size: 'M', stock: 35 },
        { color: 'WHT', size: 'L', stock: 25 },
        { color: 'BLK', size: 'M', stock: 30 },
        { color: 'BLK', size: 'L', stock: 22 },
        { color: 'ORG', size: 'M', stock: 9 },
        { color: 'YLW', size: 'M', stock: 6 },
      ],
    },
    {
      code: 'FS-DRS-006',
      basePrice: 1650000,
      categorySlug: 'vay',
      materialCode: 'SILK',
      imageUrl: '/products/silk-dress-pink.jpg',
      vi: {
        name: 'Đầm Lụa Midi Dáng Rủ',
        slug: 'vay',
        description:
          'Thiết kế đầm midi cắt xéo vải lụa tự nhiên ôm nhẹ đường nét cơ thể, ánh bóng tinh tế.',
      },
      en: {
        name: 'Bias-Cut Silk Midi Dress',
        slug: 'dresses',
        description:
          'Fluid bias-cut midi dress crafted from luminous mulberry silk with delicate minimalist straps.',
      },
      variants: [
        { color: 'PNK', size: 'XS', stock: 8 },
        { color: 'PNK', size: 'S', stock: 14 },
        { color: 'PNK', size: 'M', stock: 12 },
        { color: 'PRP', size: 'S', stock: 6 },
        { color: 'PRP', size: 'M', stock: 9 },
        { color: 'BLK', size: 'S', stock: 11 },
      ],
    },
  ];

  for (const item of products) {
    const categoryId = getCategoryId(item.categorySlug);
    if (!categoryId) continue;

    const materialId = getMaterialId(item.materialCode) ?? null;

    const existing = await prisma.product.findUnique({
      where: { code: item.code },
    });
    if (existing) {
      console.log(`Skipping existing product ${item.code}`);
      continue;
    }

    const variantCreates = item.variants
      .map((v) => {
        const colorId = getColorId(v.color);
        const sizeId = getSizeId(v.size);
        if (!colorId || !sizeId) return null;
        return {
          colorId,
          sizeId,
          sku: `${item.code}-${v.color}-${v.size}`,
          stock: v.stock,
          isActive: true,
        };
      })
      .filter((v): v is NonNullable<typeof v> => v !== null);

    await prisma.product.create({
      data: {
        code: item.code,
        basePrice: item.basePrice,
        status: ProductStatus.ACTIVE,
        categoryId,
        materialId,
        translations: {
          create: [
            { locale: Locale.vi, ...item.vi },
            { locale: Locale.en, ...item.en },
          ],
        },
        variants: {
          create: variantCreates,
        },
        images: {
          create: [
            {
              url: item.imageUrl,
              isPrimary: true,
              sortOrder: 0,
            },
          ],
        },
      },
    });
    console.log(`Created product ${item.code} with ${variantCreates.length} variants.`);
  }

  console.log('Product seeding completed.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
