'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import {
  Boxes,
  FolderTree,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Package,
  Palette,
  Ruler,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import {
  PERMISSIONS,
  ROLE_CODES,
  type PermissionCode,
  type SupportedLocale,
} from '@fashion-store/shared';
import { AdminUserProvider } from '@/components/admin-user-context';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiClient, type AuthUser } from '@/lib/api';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  labelKey:
    | 'dashboard'
    | 'orders'
    | 'products'
    | 'inventory'
    | 'categories'
    | 'colors'
    | 'sizes'
    | 'materials'
    | 'users'
    | 'roles';
  icon: React.ComponentType<{ className?: string }>;
  requiredPermission?: PermissionCode;
}

const ADMIN_USER_CACHE_KEY = 'fashion_store_admin_user';

const NAV_ITEMS: NavItem[] = [
  { href: '/admin', labelKey: 'dashboard', icon: LayoutDashboard },
  {
    href: '/admin/orders',
    labelKey: 'orders',
    icon: ShoppingCart,
    requiredPermission: PERMISSIONS.ORDER_READ,
  },
  {
    href: '/admin/products',
    labelKey: 'products',
    icon: Package,
    requiredPermission: PERMISSIONS.PRODUCT_READ,
  },
  {
    href: '/admin/inventory',
    labelKey: 'inventory',
    icon: Boxes,
    requiredPermission: PERMISSIONS.INVENTORY_UPDATE,
  },
  {
    href: '/admin/categories',
    labelKey: 'categories',
    icon: FolderTree,
    requiredPermission: PERMISSIONS.MASTER_DATA_MANAGE,
  },
  {
    href: '/admin/colors',
    labelKey: 'colors',
    icon: Palette,
    requiredPermission: PERMISSIONS.MASTER_DATA_MANAGE,
  },
  {
    href: '/admin/sizes',
    labelKey: 'sizes',
    icon: Ruler,
    requiredPermission: PERMISSIONS.MASTER_DATA_MANAGE,
  },
  {
    href: '/admin/materials',
    labelKey: 'materials',
    icon: Layers,
    requiredPermission: PERMISSIONS.MASTER_DATA_MANAGE,
  },
  {
    href: '/admin/users',
    labelKey: 'users',
    icon: ShieldCheck,
    requiredPermission: PERMISSIONS.USER_READ,
  },
  {
    href: '/admin/roles',
    labelKey: 'roles',
    icon: KeyRound,
    requiredPermission: PERMISSIONS.ROLE_MANAGE,
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const tCommon = useTranslations('common');
  const tNav = useTranslations('admin.nav');
  const locale = useLocale() as SupportedLocale;
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const isLoginRoute = pathname === `/${locale}/admin/login`;

  useEffect(() => {
    if (isLoginRoute) {
      setLoading(false);
      return;
    }

    let active = true;

    try {
      const cached = sessionStorage.getItem(ADMIN_USER_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as AuthUser;
        if (parsed?.id && parsed.roleCode !== ROLE_CODES.CUSTOMER) {
          setUser(parsed);
          setLoading(false);
        }
      }
    } catch {
      // ignore storage errors
    }

    apiClient
      .get<{ user: AuthUser }>('/auth/me', locale)
      .then((res) => {
        if (!active) return;
        if (res.user.roleCode === ROLE_CODES.CUSTOMER) {
          sessionStorage.removeItem(ADMIN_USER_CACHE_KEY);
          router.replace(`/${locale}`);
          return;
        }
        sessionStorage.setItem(ADMIN_USER_CACHE_KEY, JSON.stringify(res.user));
        setUser(res.user);
      })
      .catch(() => {
        if (!active) return;
        sessionStorage.removeItem(ADMIN_USER_CACHE_KEY);
        router.replace(`/${locale}/admin/login`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isLoginRoute, locale, router]);

  const handleLogout = async () => {
    sessionStorage.removeItem(ADMIN_USER_CACHE_KEY);
    await apiClient.post('/auth/logout', undefined, locale).catch(() => {});
    router.replace(`/${locale}/admin/login`);
  };

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">
        {tCommon('loading')}
      </div>
    );
  }

  const hasPermission = (perm?: PermissionCode) => {
    if (!perm || user.roleCode === ROLE_CODES.SUPER_ADMIN) return true;
    return user.permissions.includes(perm);
  };

  return (
    <AdminUserProvider user={user}>
      <div className="flex min-h-screen bg-neutral-50">
        {/* Sidebar */}
        <aside className="flex w-64 flex-col border-r border-neutral-200 bg-white">
          <div className="flex h-16 items-center border-b border-neutral-200 px-6">
            <span className="text-base font-bold tracking-tight text-neutral-900">
              {tCommon('appName')}
            </span>
          </div>

          <nav className="flex-1 space-y-1 p-4">
            {NAV_ITEMS.filter((item) => hasPermission(item.requiredPermission)).map(
              (item) => {
                const fullHref = `/${locale}${item.href}`;
                const isActive =
                  item.href === '/admin'
                    ? pathname === fullHref
                    : pathname.startsWith(fullHref);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={fullHref}
                    className={cn(
                      'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-neutral-900 text-white'
                        : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {tNav(item.labelKey)}
                  </Link>
                );
              },
            )}
          </nav>

          <div className="border-t border-neutral-200 p-4">
            <Link
              href={`/${locale}/admin/profile`}
              className="mb-3 block rounded-md p-1.5 transition-colors hover:bg-neutral-100"
            >
              <p className="truncate text-sm font-medium text-neutral-900">
                {user.fullName}
              </p>
              <Badge variant="secondary" className="mt-1">
                {user.roleCode}
              </Badge>
            </Link>
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              {tCommon('logout')}
            </Button>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex flex-1 flex-col">
          <header className="flex h-16 items-center justify-end border-b border-neutral-200 bg-white px-6">
            <LanguageSwitcher />
          </header>
          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    </AdminUserProvider>
  );
}
