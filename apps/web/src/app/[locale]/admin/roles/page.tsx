'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ROLE_CODES, type SupportedLocale } from '@fashion-store/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ApiError, apiClient } from '@/lib/api';

interface PermissionItem {
  id: string;
  code: string;
  module: string;
  description?: string;
}

interface RoleSummary {
  id: string;
  code: string;
  name: string;
  description?: string;
  permissions?: { permission: PermissionItem }[];
  _count?: { users: number };
}

export default function RolesPage() {
  const t = useTranslations('admin.roles');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [roles, setRoles] = useState<RoleSummary[]>([]);
  const [allPermissions, setAllPermissions] = useState<PermissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    try {
      const [rolesData, permsData] = await Promise.all([
        apiClient.get<RoleSummary[]>('/roles', locale),
        apiClient.get<PermissionItem[]>('/roles/permissions', locale),
      ]);
      setRoles(rolesData);
      setAllPermissions(permsData);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load roles');
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const handleTogglePermission = (roleId: string, perm: PermissionItem) => {
    setRoles((prev) =>
      prev.map((role) => {
        if (role.id !== roleId) return role;
        const current = role.permissions ?? [];
        const exists = current.some((rp) => rp.permission.id === perm.id);
        return {
          ...role,
          permissions: exists
            ? current.filter((rp) => rp.permission.id !== perm.id)
            : [...current, { permission: perm }],
        };
      }),
    );
  };

  const handleSave = async (role: RoleSummary) => {
    setError(null);
    setSavingRoleId(role.id);
    try {
      await apiClient.patch(
        `/roles/${role.id}/permissions`,
        {
          permissionIds: (role.permissions ?? []).map((rp) => rp.permission.id),
        },
        locale,
      );
      loadRoles();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to save permissions',
      );
    } finally {
      setSavingRoleId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
        <p className="text-sm text-neutral-500">{t('subtitle')}</p>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t('tableTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500">
                  <th className="w-14 py-2 pr-4">{t('stt')}</th>
                  <th className="py-2 pr-4">{t('roleName')}</th>
                  <th className="py-2 pr-4">{t('usersCount')}</th>
                  <th className="py-2 pr-4">{t('permissions')}</th>
                  <th className="py-2">{tCommon('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-6 text-center text-sm text-neutral-500"
                    >
                      {tCommon('loading')}
                    </td>
                  </tr>
                ) : (
                  roles.map((role, idx) => {
                    const isSuperAdmin = role.code === ROLE_CODES.SUPER_ADMIN;
                    const assignedIds = new Set(
                      (role.permissions ?? []).map((rp) => rp.permission.id),
                    );

                    return (
                      <tr key={role.id} className="align-top">
                        <td className="py-3 pr-4 font-mono text-xs text-neutral-500">
                          {idx + 1}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-neutral-900">
                            {role.name}
                          </p>
                          <Badge variant="secondary" className="mt-1">
                            {role.code}
                          </Badge>
                          {role.description && (
                            <p className="mt-1 text-xs text-neutral-500">
                              {role.description}
                            </p>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-neutral-700">
                          {role._count?.users ?? 0}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex flex-wrap gap-1.5">
                            {allPermissions.map((perm) => {
                              const checked =
                                isSuperAdmin || assignedIds.has(perm.id);
                              return (
                                <label
                                  key={perm.id}
                                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-xs ${
                                    checked
                                      ? 'border-neutral-900 bg-neutral-900 text-white'
                                      : 'border-neutral-200 bg-white text-neutral-700'
                                  } ${
                                    isSuperAdmin
                                      ? 'cursor-not-allowed opacity-80'
                                      : ''
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    className="sr-only"
                                    checked={checked}
                                    disabled={isSuperAdmin}
                                    onChange={() =>
                                      handleTogglePermission(role.id, perm)
                                    }
                                  />
                                  {perm.code}
                                </label>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-3">
                          {!isSuperAdmin && (
                            <Button
                              size="sm"
                              disabled={savingRoleId === role.id}
                              onClick={() => handleSave(role)}
                            >
                              {savingRoleId === role.id
                                ? tCommon('saving')
                                : tCommon('save')}
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
