'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Eye, Pencil, Plus, Search, X } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  UserFormModal,
  type EditableUser,
  type RoleOption,
} from '@/components/users/user-form-modal';
import { ApiError, apiClient } from '@/lib/api';

interface StaffUser extends EditableUser {
  lastLoginAt?: string | null;
}

export default function UsersPage() {
  const t = useTranslations('admin.users');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const [users, setUsers] = useState<StaffUser[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter & Search state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    apiClient
      .get<RoleOption[]>('/roles', locale)
      .then(setRoles)
      .catch(() => setRoles([]));
  }, [locale]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (roleFilter) params.set('roleId', roleFilter);
      if (statusFilter) params.set('isActive', statusFilter);

      const query = params.toString();
      const usersData = await apiClient.get<StaffUser[]>(
        `/users${query ? `?${query}` : ''}`,
        locale,
      );
      setUsers(usersData);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [locale, debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const hasActiveFilters = Boolean(searchInput || roleFilter || statusFilter);

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setRoleFilter('');
    setStatusFilter('');
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setModalOpen(true);
  };

  const openEditModal = (user: StaffUser, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingUser(user);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
          <p className="text-sm text-neutral-500">{t('subtitle')}</p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          {t('createUser')}
        </Button>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="pl-9"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-10 rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-800"
        >
          <option value="">{t('allRoles')}</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({r.code})
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-800"
        >
          <option value="">{t('allStatuses')}</option>
          <option value="true">{tCommon('active')}</option>
          <option value="false">{tCommon('inactive')}</option>
        </select>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <X className="h-4 w-4" />
            {t('resetFilters')}
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('userListTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500">
                  <th className="w-14 py-2 pr-4">{t('stt')}</th>
                  <th className="py-2 pr-4">{t('fullName')}</th>
                  <th className="py-2 pr-4">{t('email')}</th>
                  <th className="py-2 pr-4">{t('phone')}</th>
                  <th className="py-2 pr-4">{t('role')}</th>
                  <th className="py-2 pr-4">{tCommon('status')}</th>
                  <th className="py-2">{tCommon('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-6 text-center text-sm text-neutral-500"
                    >
                      {tCommon('loading')}
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-6 text-center text-sm text-neutral-500"
                    >
                      {t('emptyUsers')}
                    </td>
                  </tr>
                ) : (
                  users.map((u, idx) => (
                    <tr
                      key={u.id}
                      onClick={() =>
                        router.push(`/${locale}/admin/users/${u.id}`)
                      }
                      className="cursor-pointer transition-colors hover:bg-neutral-50"
                    >
                      <td className="py-3 pr-4 font-mono text-xs text-neutral-500">
                        {idx + 1}
                      </td>
                      <td className="py-3 pr-4 font-medium text-neutral-900">
                        {u.fullName}
                      </td>
                      <td className="py-3 pr-4 text-neutral-600">{u.email}</td>
                      <td className="py-3 pr-4 text-neutral-600">
                        {u.phone ?? '—'}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="secondary">{u.role.code}</Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={u.isActive ? 'default' : 'outline'}>
                          {u.isActive ? tCommon('active') : tCommon('inactive')}
                        </Badge>
                      </td>
                      <td
                        className="flex items-center gap-2 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Link href={`/${locale}/admin/users/${u.id}`}>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-3.5 w-3.5" />
                            {t('viewDetail')}
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => openEditModal(u, e)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          {tCommon('edit')}
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <UserFormModal
        open={modalOpen}
        editingUser={editingUser}
        roles={roles}
        locale={locale}
        onClose={() => setModalOpen(false)}
        onSaved={loadUsers}
      />
    </div>
  );
}
