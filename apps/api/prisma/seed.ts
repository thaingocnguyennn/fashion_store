import { Locale, PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PERMISSIONS, ROLE_CODES } from '@fashion-store/shared';

const prisma = new PrismaClient();

const PERMISSION_DEFINITIONS = [
  { code: PERMISSIONS.USER_READ, module: 'user', description: 'View users' },
  { code: PERMISSIONS.USER_MANAGE, module: 'user', description: 'Create, update, disable users' },
  { code: PERMISSIONS.ROLE_MANAGE, module: 'user', description: 'Manage roles and permissions' },
  { code: PERMISSIONS.PRODUCT_READ, module: 'product', description: 'View products and variants' },
  { code: PERMISSIONS.PRODUCT_CREATE, module: 'product', description: 'Create products and variants' },
  { code: PERMISSIONS.PRODUCT_UPDATE, module: 'product', description: 'Update products and variants' },
  { code: PERMISSIONS.PRODUCT_DELETE, module: 'product', description: 'Delete or archive products' },
  { code: PERMISSIONS.INVENTORY_UPDATE, module: 'inventory', description: 'Update variant stock quantities' },
  { code: PERMISSIONS.MASTER_DATA_MANAGE, module: 'master_data', description: 'Manage categories, colors, sizes' },
  { code: PERMISSIONS.ORDER_READ, module: 'order', description: 'View customer orders' },
  { code: PERMISSIONS.ORDER_MANAGE, module: 'order', description: 'Update order status and manage orders' },
];

const ROLE_DEFINITIONS = [
  {
    code: ROLE_CODES.SUPER_ADMIN,
    name: 'Super Admin',
    description: 'Full access to all system modules',
    permissions: Object.values(PERMISSIONS),
  },
  {
    code: ROLE_CODES.PRODUCT_MANAGER,
    name: 'Product Manager',
    description: 'Manage products, variants, categories, colors, and sizes',
    permissions: [
      PERMISSIONS.PRODUCT_READ,
      PERMISSIONS.PRODUCT_CREATE,
      PERMISSIONS.PRODUCT_UPDATE,
      PERMISSIONS.PRODUCT_DELETE,
      PERMISSIONS.INVENTORY_UPDATE,
      PERMISSIONS.MASTER_DATA_MANAGE,
    ],
  },
  {
    code: ROLE_CODES.INVENTORY_STAFF,
    name: 'Inventory Staff',
    description: 'View products and update stock quantities',
    permissions: [PERMISSIONS.PRODUCT_READ, PERMISSIONS.INVENTORY_UPDATE],
  },
  {
    code: ROLE_CODES.VIEWER,
    name: 'Viewer',
    description: 'Read-only access to products',
    permissions: [PERMISSIONS.PRODUCT_READ],
  },
  {
    code: ROLE_CODES.CUSTOMER,
    name: 'Customer',
    description: 'Storefront customer account',
    permissions: [],
  },
];

const SAMPLE_COLORS = [
  { code: 'BLK', hexCode: '#111111', vi: 'Đen', en: 'Black' },
  { code: 'WHT', hexCode: '#FFFFFF', vi: 'Trắng', en: 'White' },
  { code: 'NVY', hexCode: '#1E293B', vi: 'Xanh Navy', en: 'Navy' },
  { code: 'BGE', hexCode: '#E5D3B3', vi: 'Be', en: 'Beige' },
  { code: 'GRY', hexCode: '#6B7280', vi: 'Xám', en: 'Grey' },
  { code: 'RED', hexCode: '#DC2626', vi: 'Đỏ', en: 'Red' },
  { code: 'BLU', hexCode: '#2563EB', vi: 'Xanh dương', en: 'Blue' },
  { code: 'GRN', hexCode: '#16A34A', vi: 'Xanh lá', en: 'Green' },
  { code: 'ORG', hexCode: '#F97316', vi: 'Cam', en: 'Orange' },
  { code: 'YLW', hexCode: '#EAB308', vi: 'Vàng', en: 'Yellow' },
  { code: 'PRP', hexCode: '#9333EA', vi: 'Tím', en: 'Purple' },
  { code: 'PNK', hexCode: '#EC4899', vi: 'Hồng', en: 'Pink' },
];

const SAMPLE_SIZES = [
  { code: 'XS', sortOrder: 1 },
  { code: 'S', sortOrder: 2 },
  { code: 'M', sortOrder: 3 },
  { code: 'L', sortOrder: 4 },
  { code: 'XL', sortOrder: 5 },
  { code: '2XL', sortOrder: 6 },
];

const SAMPLE_CATEGORIES = [
  { sortOrder: 1, vi: 'Áo thun', viSlug: 'ao-thun', en: 'T-Shirts', enSlug: 't-shirts' },
  { sortOrder: 2, vi: 'Áo Polo', viSlug: 'ao-polo', en: 'Polo Shirts', enSlug: 'polo-shirts' },
  { sortOrder: 3, vi: 'Áo sơ mi', viSlug: 'ao-so-mi', en: 'Shirts', enSlug: 'shirts' },
  { sortOrder: 4, vi: 'Áo khoác', viSlug: 'ao-khoac', en: 'Jackets', enSlug: 'jackets' },
  { sortOrder: 5, vi: 'Quần Jean', viSlug: 'quan-jean', en: 'Jeans', enSlug: 'jeans' },
  { sortOrder: 6, vi: 'Quần Tây', viSlug: 'quan-tay', en: 'Trousers', enSlug: 'trousers' },
  { sortOrder: 7, vi: 'Váy', viSlug: 'vay', en: 'Dresses', enSlug: 'dresses' },
];

const SAMPLE_MATERIALS = [
  { code: 'COTTON', vi: 'Vải Cotton', en: 'Cotton' },
  { code: 'LINEN', vi: 'Vải Lanh', en: 'Linen' },
  { code: 'POLY', vi: 'Polyester', en: 'Polyester' },
  { code: 'DENIM', vi: 'Vải Jean (Denim)', en: 'Denim' },
  { code: 'WOOL', vi: 'Len', en: 'Wool' },
  { code: 'SILK', vi: 'Lụa', en: 'Silk' },
];

async function main() {
  console.log('Seeding RBAC permissions & roles...');

  const permissionMap = new Map<string, string>();
  for (const perm of PERMISSION_DEFINITIONS) {
    const record = await prisma.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module, description: perm.description },
      create: perm,
    });
    permissionMap.set(record.code, record.id);
  }

  let superAdminRoleId = '';
  for (const roleDef of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { code: roleDef.code },
      update: { name: roleDef.name, description: roleDef.description },
      create: {
        code: roleDef.code,
        name: roleDef.name,
        description: roleDef.description,
      },
    });

    if (roleDef.code === ROLE_CODES.SUPER_ADMIN) {
      superAdminRoleId = role.id;
    }

    for (const permCode of roleDef.permissions) {
      const permissionId = permissionMap.get(permCode);
      if (!permissionId) continue;

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId,
        },
      });
    }
  }

  console.log('Seeding SUPER_ADMIN account...');
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@fashionstore.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123456';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { roleId: superAdminRoleId, isActive: true },
    create: {
      email: adminEmail,
      passwordHash,
      fullName: 'Super Admin',
      roleId: superAdminRoleId,
      isActive: true,
    },
  });

  console.log('Seeding sample colors & sizes...');
  for (const c of SAMPLE_COLORS) {
    const color = await prisma.color.upsert({
      where: { code: c.code },
      update: { hexCode: c.hexCode },
      create: { code: c.code, hexCode: c.hexCode },
    });

    await prisma.colorTranslation.upsert({
      where: { colorId_locale: { colorId: color.id, locale: Locale.vi } },
      update: { name: c.vi },
      create: { colorId: color.id, locale: Locale.vi, name: c.vi },
    });

    await prisma.colorTranslation.upsert({
      where: { colorId_locale: { colorId: color.id, locale: Locale.en } },
      update: { name: c.en },
      create: { colorId: color.id, locale: Locale.en, name: c.en },
    });
  }

  for (const s of SAMPLE_SIZES) {
    await prisma.size.upsert({
      where: { code: s.code },
      update: { sortOrder: s.sortOrder },
      create: s,
    });
  }

  console.log('Seeding sample categories & materials...');
  for (const cat of SAMPLE_CATEGORIES) {
    const existingTrans = await prisma.categoryTranslation.findUnique({
      where: { locale_slug: { locale: Locale.vi, slug: cat.viSlug } },
      select: { categoryId: true },
    });

    if (existingTrans) {
      await prisma.category.update({
        where: { id: existingTrans.categoryId },
        data: { sortOrder: cat.sortOrder },
      });
    } else {
      await prisma.category.create({
        data: {
          sortOrder: cat.sortOrder,
          translations: {
            create: [
              { locale: Locale.vi, name: cat.vi, slug: cat.viSlug },
              { locale: Locale.en, name: cat.en, slug: cat.enSlug },
            ],
          },
        },
      });
    }
  }

  for (const mat of SAMPLE_MATERIALS) {
    const material = await prisma.material.upsert({
      where: { code: mat.code },
      update: {},
      create: { code: mat.code },
    });

    await prisma.materialTranslation.upsert({
      where: { materialId_locale: { materialId: material.id, locale: Locale.vi } },
      update: { name: mat.vi },
      create: { materialId: material.id, locale: Locale.vi, name: mat.vi },
    });

    await prisma.materialTranslation.upsert({
      where: { materialId_locale: { materialId: material.id, locale: Locale.en } },
      update: { name: mat.en },
      create: { materialId: material.id, locale: Locale.en, name: mat.en },
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
