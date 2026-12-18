'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, apiClient } from '@/lib/api';

interface MaterialItem {
  id: string;
  code: string;
  localizedName: string;
  translations: { locale: 'vi' | 'en'; name: string }[];
}

export default function MaterialsPage() {
  const t = useTranslations('admin.masterData');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MaterialItem | null>(null);
  const [matCode, setMatCode] = useState('');
  const [matVi, setMatVi] = useState('');
  const [matEn, setMatEn] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMaterials = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<MaterialItem[]>(
        '/master-data/materials',
        locale,
      );
      setMaterials(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to load materials',
      );
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  const openCreateModal = () => {
    setEditing(null);
    setMatCode('');
    setMatVi('');
    setMatEn('');
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: MaterialItem) => {
    const vi = item.translations.find((tr) => tr.locale === 'vi');
    const en = item.translations.find((tr) => tr.locale === 'en');
    setEditing(item);
    setMatCode(item.code);
    setMatVi(vi?.name ?? '');
    setMatEn(en?.name ?? '');
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (editing) {
        await apiClient.patch(
          `/master-data/materials/${editing.id}`,
          {
            translations: [
              { locale: 'vi', name: matVi.trim() },
              { locale: 'en', name: matEn.trim() },
            ],
          },
          locale,
        );
      } else {
        await apiClient.post(
          '/master-data/materials',
          {
            code: matCode.trim(),
            translations: [
              { locale: 'vi', name: matVi.trim() },
              { locale: 'en', name: matEn.trim() },
            ],
          },
          locale,
        );
      }
      setModalOpen(false);
      loadMaterials();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to save material',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await apiClient.delete(`/master-data/materials/${id}`, locale);
      loadMaterials();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            {t('materials')}
          </h1>
          <p className="text-sm text-neutral-500">{t('subtitle')}</p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          {tCommon('create')}
        </Button>
      </div>

      {error && !modalOpen && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t('materials')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500">
                  <th className="w-14 py-2 pr-4">#</th>
                  <th className="py-2 pr-4">{t('code')}</th>
                  <th className="py-2 pr-4">{t('nameVi')}</th>
                  <th className="py-2 pr-4">{t('nameEn')}</th>
                  <th className="py-2">{tCommon('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-6 text-center text-neutral-500"
                    >
                      {tCommon('loading')}
                    </td>
                  </tr>
                ) : (
                  materials.map((m, idx) => {
                    const vi = m.translations.find((tr) => tr.locale === 'vi');
                    const en = m.translations.find((tr) => tr.locale === 'en');
                    return (
                      <tr key={m.id}>
                        <td className="py-3 pr-4 font-mono text-xs text-neutral-500">
                          {idx + 1}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs font-medium text-neutral-900">
                          {m.code}
                        </td>
                        <td className="py-3 pr-4 font-medium text-neutral-900">
                          {vi?.name ?? '—'}
                        </td>
                        <td className="py-3 pr-4 font-medium text-neutral-900">
                          {en?.name ?? '—'}
                        </td>
                        <td className="flex items-center gap-2 py-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(m)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            {tCommon('edit')}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(m.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>
                {editing ? tCommon('edit') : tCommon('create')}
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
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="space-y-1">
                  <Label>{t('code')}</Label>
                  <Input
                    value={matCode}
                    onChange={(e) => setMatCode(e.target.value)}
                    disabled={Boolean(editing)}
                    placeholder="COTTON"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('nameVi')}</Label>
                  <Input
                    value={matVi}
                    onChange={(e) => setMatVi(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('nameEn')}</Label>
                  <Input
                    value={matEn}
                    onChange={(e) => setMatEn(e.target.value)}
                    required
                  />
                </div>
                {error && (
                  <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                    {error}
                  </p>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setModalOpen(false)}
                  >
                    {tCommon('cancel')}
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? tCommon('saving') : tCommon('save')}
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
