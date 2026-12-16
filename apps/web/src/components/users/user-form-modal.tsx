'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { ROLE_CODES, type SupportedLocale } from '@fashion-store/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, apiClient } from '@/lib/api';

export interface RoleOption {
  id: string;
  code: string;
  name: string;
}

export interface EditableUser {
  id: string;
  email: string;
  fullName: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  phone?: string | null;
  dateOfBirth?: string | null;
  isActive: boolean;
  role: { id: string; code: string; name: string };
}

interface UserFormModalProps {
  open: boolean;
  editingUser: EditableUser | null;
  roles: RoleOption[];
  locale: SupportedLocale;
  onClose: () => void;
  onSaved: () => void;
}

export function UserFormModal({
  open,
  editingUser,
  roles,
  locale,
  onClose,
  onSaved,
}: UserFormModalProps) {
  const t = useTranslations('admin.users');
  const tCommon = useTranslations('common');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gender, setGender] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [roleId, setRoleId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    const defaultRole =
      roles.find(
        (r) =>
          r.code !== ROLE_CODES.SUPER_ADMIN && r.code !== ROLE_CODES.CUSTOMER,
      ) ?? roles[0];

    setError(null);
    setPassword('');
    setConfirmPassword('');

    if (editingUser) {
      setFullName(editingUser.fullName);
      setEmail(editingUser.email);
      setGender(editingUser.gender ?? '');
      setPhone(editingUser.phone ?? '');
      setDateOfBirth(
        editingUser.dateOfBirth ? editingUser.dateOfBirth.slice(0, 10) : '',
      );
      setRoleId(editingUser.role.id);
      setIsActive(editingUser.isActive);
    } else {
      setFullName('');
      setEmail('');
      setGender('');
      setPhone('');
      setDateOfBirth('');
      setRoleId(defaultRole?.id ?? '');
      setIsActive(true);
    }
  }, [open, editingUser, roles]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const phoneRegex = /^[0-9+\s().-]{8,20}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (trimmedName.length < 2) {
      setError(t('validationFullName'));
      return;
    }

    if (!editingUser && !emailRegex.test(trimmedEmail)) {
      setError(t('validationEmail'));
      return;
    }

    if (!editingUser || password.trim() || confirmPassword.trim()) {
      if (password.length < 6) {
        setError(t('validationPasswordMin'));
        return;
      }
      if (password !== confirmPassword) {
        setError(t('passwordMismatch'));
        return;
      }
    }

    if (!editingUser && !trimmedPhone) {
      setError(t('validationPhoneRequired'));
      return;
    }

    if (trimmedPhone && !phoneRegex.test(trimmedPhone)) {
      setError(t('validationPhoneInvalid'));
      return;
    }

    if (!roleId) {
      setError(t('validationRoleRequired'));
      return;
    }

    setSubmitting(true);
    try {
      if (editingUser) {
        await apiClient.patch(
          `/users/${editingUser.id}`,
          {
            fullName: trimmedName,
            gender: gender || null,
            phone: trimmedPhone || null,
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
            fullName: trimmedName,
            email: trimmedEmail,
            password,
            phone: trimmedPhone,
            ...(gender ? { gender } : {}),
            ...(dateOfBirth ? { dateOfBirth } : {}),
            roleId,
            isActive,
          },
          locale,
        );
      }
      onClose();
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save user');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <Card className="max-h-[90vh] w-full max-w-md overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{editingUser ? t('editUser') : t('createUser')}</CardTitle>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1">
              <Label>
                {t('fullName')} <span className="text-red-500">*</span>
              </Label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <Label>
                {t('email')} {!editingUser && <span className="text-red-500">*</span>}
              </Label>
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
                {editingUser ? t('newPasswordOptional') : t('password')}{' '}
                {!editingUser && <span className="text-red-500">*</span>}
              </Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required={!editingUser}
              />
            </div>

            <div className="space-y-1">
              <Label>
                {t('confirmPassword')}{' '}
                {(!editingUser || Boolean(password)) && (
                  <span className="text-red-500">*</span>
                )}
              </Label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required={!editingUser || Boolean(password)}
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
              <Label>
                {t('phone')} {!editingUser && <span className="text-red-500">*</span>}
              </Label>
              <Input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required={!editingUser}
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
              <Button type="button" variant="outline" onClick={onClose}>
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
  );
}
