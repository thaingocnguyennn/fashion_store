'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, Pencil } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  UserFormModal,
  type RoleOption,
} from '@/components/users/user-form-modal';
import { ApiError, apiClient } from '@/lib/api';

interface UserDetail {
  id: string;
  email: string;
  fullName: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  phone?: string | null;
  dateOfBirth?: string | null;
  lastLoginAt?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  role: {
    id: string;
    code: string;
    name: string;
    description?: string | null;
    permissions: {
      permission: {
        id: string;
        code: string;
        module: string;
        description?: string | null;
      };
    }[];
  };
}

export default function UserDetailPage() {
  const params = useParams<{ id: string }>();
  const t = useTranslations('admin.users');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [user, setUser] = useState<UserDetail | null>(null);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadUser = useCallback(async () => {
    try {
      const [userData, rolesData] = await Promise.all([
        apiClient.get<UserDetail>(`/users/${params.id}`, locale),
        apiClient.get<RoleOption[]>('/roles', locale).catch(() => []),
      ]);
      setUser(userData);
      setRoles(rolesData);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'User not found');
    }
  }, [params.id, locale]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  if (error) {
    return (
      <div className="space-y-4">
        <Link href={`/${locale}/admin/users`}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            {t('backToUsers')}
          </Button>
        </Link>
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      </div>
    );
  }

  if (!user) {
    return <p className="text-sm text-neutral-500">{tCommon('loading')}</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href={`/${locale}/admin/users`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" />
              {t('backToUsers')}
            </Button>
          </Link>
          <h1 className="text-2xl font-bold text-neutral-900">
            {t('userDetailTitle')}
          </h1>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Pencil className="h-4 w-4" />
          {tCommon('edit')}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{user.fullName}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase text-neutral-500">ID</p>
            <p className="mt-1 font-mono text-sm text-neutral-800">{user.id}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-neutral-500">
              {t('email')}
            </p>
            <p className="mt-1 text-sm text-neutral-800">{user.email}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-neutral-500">
              {t('gender')}
            </p>
            <p className="mt-1 text-sm text-neutral-800">
              {user.gender === 'MALE'
                ? t('genderMale')
                : user.gender === 'FEMALE'
                  ? t('genderFemale')
                  : user.gender === 'OTHER'
                    ? t('genderOther')
                    : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-neutral-500">
              {t('phone')}
            </p>
            <p className="mt-1 text-sm text-neutral-800">{user.phone ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-neutral-500">
              {t('dateOfBirth')}
            </p>
            <p className="mt-1 text-sm text-neutral-800">
              {user.dateOfBirth
                ? new Date(user.dateOfBirth).toLocaleDateString()
                : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-neutral-500">
              {t('lastLoginAt')}
            </p>
            <p className="mt-1 text-sm text-neutral-800">
              {user.lastLoginAt
                ? new Date(user.lastLoginAt).toLocaleString()
                : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-neutral-500">
              {t('role')}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <Badge variant="secondary">{user.role.code}</Badge>
              <span className="text-sm text-neutral-600">{user.role.name}</span>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-neutral-500">
              {tCommon('status')}
            </p>
            <div className="mt-1">
              <Badge variant={user.isActive ? 'default' : 'outline'}>
                {user.isActive ? tCommon('active') : tCommon('inactive')}
              </Badge>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-neutral-500">
              {t('createdAt')}
            </p>
            <p className="mt-1 text-sm text-neutral-700">
              {new Date(user.createdAt).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-neutral-500">
              {t('updatedAt')}
            </p>
            <p className="mt-1 text-sm text-neutral-700">
              {new Date(user.updatedAt).toLocaleString()}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('userPermissions')}</CardTitle>
        </CardHeader>
        <CardContent>
          {user.role.permissions.length === 0 ? (
            <p className="text-sm text-neutral-500">{t('noPermissions')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-500">
                    <th className="w-14 py-2 pr-4">{t('stt')}</th>
                    <th className="py-2 pr-4">{t('permissionCode')}</th>
                    <th className="py-2 pr-4">{t('module')}</th>
                    <th className="py-2">{t('description')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {user.role.permissions.map((rp, idx) => (
                    <tr key={rp.permission.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs text-neutral-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant="outline">{rp.permission.code}</Badge>
                      </td>
                      <td className="py-2.5 pr-4 text-neutral-600">
                        {rp.permission.module}
                      </td>
                      <td className="py-2.5 text-neutral-600">
                        {rp.permission.description ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <UserFormModal
        open={modalOpen}
        editingUser={user}
        roles={roles}
        locale={locale}
        onClose={() => setModalOpen(false)}
        onSaved={loadUser}
      />
    </div>
  );
}
