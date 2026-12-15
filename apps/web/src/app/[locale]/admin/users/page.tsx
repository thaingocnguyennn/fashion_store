'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Eye, Pencil, Plus, X } from 'lucide-react';
import { ROLE_CODES, type SupportedLocale } from '@fashion-store/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, apiClient } from '@/lib/api';

interface RoleOption {
  id: string;
  code: string;
  name: string;
}

interface StaffUser {
  id: string;
  email: string;
  fullName: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  phone?: string | null;
  dateOfBirth?: string | null;
  lastLoginAt?: string | null;
  isActive: boolean;
  role: { id: string; code: string; name: string };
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

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<string>('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [roleId, setRoleId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersData, rolesData] = await Promise.all([
        apiClient.get<StaffUser[]>('/users', locale),
        apiClient.get<RoleOption[]>('/roles', locale).catch(() => []),
      ]);
      setUsers(usersData);
      setRoles(rolesData);
      setRoleId((prev) => {
        if (prev || rolesData.length === 0) return prev;
        const defaultRole =
          rolesData.find(
            (r) =>
              r.code !== ROLE_CODES.SUPER_ADMIN &&
              r.code !== ROLE_CODES.CUSTOMER,
          ) ?? rolesData[0];
        return defaultRole.id;
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    const defaultRole =
      roles.find(
        (r) =>
          r.code !== ROLE_CODES.SUPER_ADMIN && r.code !== ROLE_CODES.CUSTOMER,
      ) ?? roles[0];
    setEditingUser(null);
    setFullName('');
    setEmail('');
    setPassword('');
    setGender('');
    setPhone('');
    setDateOfBirth('');
    setRoleId(defaultRole?.id ?? '');
    setIsActive(true);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (user: StaffUser, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingUser(user);
    setFullName(user.fullName);
    setEmail(user.email);
    setPassword('');
    setGender(user.gender ?? '');
    setPhone(user.phone ?? '');
    setDateOfBirth(user.dateOfBirth ? user.dateOfBirth.slice(0, 10) : '');
    setRoleId(user.role.id);
    setIsActive(user.isActive);
    setError(null);
    setModalOpen(true);
  };

  const handleSubmitModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (editingUser) {
        await apiClient.patch(
          `/users/${editingUser.id}`,
          {
            fullName,
            gender: gender || null,
            phone: phone || null,
            dateOfBirth: dateOfBirth || null,
            roleId,
            isActive,
            ...(password.trim() ? { password } : {}),
          },
          locale,
        );
      } else {
        await apiClient.post(
          '/users',
          {
            fullName,
            email,
            password,
            ...(gender ? { gender } : {}),
            ...(phone ? { phone } : {}),
            ...(dateOfBirth ? { dateOfBirth } : {}),
            roleId,
            isActive,
          },
          locale,
        );
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save user');
    } finally {
      setSubmitting(false);
    }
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

      {error && !modalOpen && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>
                {editingUser ? t('editUser') : t('createUser')}
              </CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setModalOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitModal} className="space-y-4">
                <div className="space-y-1">
                  <Label>{t('fullName')}</Label>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    minLength={2}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label>{t('email')}</Label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={Boolean(editingUser)}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label>
                    {editingUser ? t('newPasswordOptional') : t('password')}
                  </Label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={editingUser ? undefined : 6}
                    required={!editingUser}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>{t('gender')}</Label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">—</option>
                      <option value="MALE">{t('genderMale')}</option>
                      <option value="FEMALE">{t('genderFemale')}</option>
                      <option value="OTHER">{t('genderOther')}</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label>{t('dateOfBirth')}</Label>
                    <Input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label>{t('phone')}</Label>
                  <Input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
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

                <label className="flex items-center gap-2 text-sm font-medium text-neutral-800">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded border-neutral-300"
                  />
                  {tCommon('active')}
                </label>

                {error && (
                  <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                    {error}
                  </p>
                )}

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setModalOpen(false)}
                  >
                    {tCommon('cancel')}
                  </Button>
                  <Button type="submit" disabled={submitting || !roleId}>
                    {submitting ? tCommon('saving') : tCommon('save')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
