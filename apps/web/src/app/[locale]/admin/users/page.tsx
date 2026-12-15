'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ROLE_CODES, type SupportedLocale } from '@fashion-store/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
}

interface StaffUser {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  role: { id: string; code: string; name: string };
}

export default function UsersPage() {
  const t = useTranslations('admin.users');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [users, setUsers] = useState<StaffUser[]>([]);
  const [roles, setRoles] = useState<RoleSummary[]>([]);
  const [allPermissions, setAllPermissions] = useState<PermissionItem[]>([]);
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Create form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [usersData, rolesData, permsData] = await Promise.all([
        apiClient.get<StaffUser[]>('/users', locale),
        apiClient.get<RoleSummary[]>('/roles', locale).catch(() => []),
        apiClient
          .get<PermissionItem[]>('/roles/permissions', locale)
          .catch(() => []),
      ]);
      setUsers(usersData);
      setRoles(rolesData);
      setAllPermissions(permsData);
      if (rolesData.length > 0 && !roleId) {
        const defaultRole =
          rolesData.find((r) => r.code !== ROLE_CODES.SUPER_ADMIN) ??
          rolesData[0];
        setRoleId(defaultRole.id);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load users');
    }
  }, [locale, roleId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiClient.post(
        '/users',
        { fullName, email, password, roleId },
        locale,
      );
      setFullName('');
      setEmail('');
      setPassword('');
      loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create user');
    }
  };

  const handleToggleActive = async (user: StaffUser) => {
    setError(null);
    try {
      await apiClient.patch(
        `/users/${user.id}`,
        { isActive: !user.isActive },
        locale,
      );
      loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update user');
    }
  };

  const handleToggleRolePermission = (roleIdTarget: string, perm: PermissionItem) => {
    setRoles((prev) =>
      prev.map((role) => {
        if (role.id !== roleIdTarget) return role;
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

  const handleSaveRolePermissions = async (role: RoleSummary) => {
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
      loadData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to save role permissions',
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

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>{t('createUser')}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateUser} className="space-y-3">
              <div className="space-y-1">
                <Label>{t('fullName')}</Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>{t('email')}</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>{t('password')}</Label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>{t('role')}</Label>
                <select
                  value={roleId}
                  onChange={(e) => setRoleId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm"
                  required
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.code})
                    </option>
                  ))}
                </select>
              </div>
              <Button type="submit" className="w-full" disabled={!roleId}>
                {tCommon('create')}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t('title')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-neutral-200">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-medium text-neutral-900">{u.fullName}</p>
                    <p className="text-xs text-neutral-500">{u.email}</p>
                    <div className="mt-1 flex gap-2">
                      <Badge variant="secondary">{u.role.code}</Badge>
                      <Badge variant={u.isActive ? 'default' : 'outline'}>
                        {u.isActive ? tCommon('active') : tCommon('inactive')}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleActive(u)}
                  >
                    {t('toggleStatus')}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {roles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{t('rolesMatrix')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {roles.map((role) => {
              const isSuperAdmin = role.code === ROLE_CODES.SUPER_ADMIN;
              const assignedIds = new Set(
                (role.permissions ?? []).map((rp) => rp.permission.id),
              );

              return (
                <div
                  key={role.id}
                  className="rounded-lg border border-neutral-200 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-neutral-900">
                        {role.name}{' '}
                        <Badge variant="secondary" className="ml-1">
                          {role.code}
                        </Badge>
                      </p>
                      <p className="text-xs text-neutral-500">
                        {role.description}
                      </p>
                    </div>
                    {!isSuperAdmin && (
                      <Button
                        size="sm"
                        disabled={savingRoleId === role.id}
                        onClick={() => handleSaveRolePermissions(role)}
                      >
                        {savingRoleId === role.id
                          ? tCommon('saving')
                          : tCommon('save')}
                      </Button>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {allPermissions.map((perm) => {
                      const checked = isSuperAdmin || assignedIds.has(perm.id);
                      return (
                        <label
                          key={perm.id}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs ${
                            checked
                              ? 'border-neutral-900 bg-neutral-900 text-white'
                              : 'border-neutral-200 bg-white text-neutral-700'
                          } ${isSuperAdmin ? 'cursor-not-allowed opacity-80' : ''}`}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={checked}
                            disabled={isSuperAdmin}
                            onChange={() =>
                              handleToggleRolePermission(role.id, perm)
                            }
                          />
                          {perm.code}
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
