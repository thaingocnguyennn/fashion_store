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

interface ColorItem {
  id: string;
  code: string;
  hexCode: string;
  localizedName: string;
  translations: { locale: 'vi' | 'en'; name: string }[];
}

export default function ColorsPage() {
  const t = useTranslations('admin.masterData');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [colors, setColors] = useState<ColorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ColorItem | null>(null);
  const [colorCode, setColorCode] = useState('');
  const [colorHex, setColorHex] = useState('#111111');
  const [colorVi, setColorVi] = useState('');
  const [colorEn, setColorEn] = useState('');
  const [saving, setSaving] = useState(false);

  const loadColors = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<ColorItem[]>(
        '/master-data/colors',
        locale,
      );
      setColors(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load colors');
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    loadColors();
  }, [loadColors]);

  const openCreateModal = () => {
    setEditing(null);
    setColorCode('');
    setColorHex('#111111');
    setColorVi('');
    setColorEn('');
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: ColorItem) => {
    const vi = item.translations.find((tr) => tr.locale === 'vi');
    const en = item.translations.find((tr) => tr.locale === 'en');
    setEditing(item);
    setColorCode(item.code);
    setColorHex(item.hexCode);
    setColorVi(vi?.name ?? '');
    setColorEn(en?.name ?? '');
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
          `/master-data/colors/${editing.id}`,
          {
            hexCode: colorHex,
            translations: [
              { locale: 'vi', name: colorVi.trim() },
              { locale: 'en', name: colorEn.trim() },
            ],
          },
          locale,
        );
      } else {
        await apiClient.post(
          '/master-data/colors',
          {
            code: colorCode.trim(),
            hexCode: colorHex,
            translations: [
              { locale: 'vi', name: colorVi.trim() },
              { locale: 'en', name: colorEn.trim() },
            ],
          },
          locale,
        );
      }
      setModalOpen(false);
      loadColors();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save color');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await apiClient.delete(`/master-data/colors/${id}`, locale);
      loadColors();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{t('colors')}</h1>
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
          <CardTitle>{t('colors')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500">
                  <th className="w-14 py-2 pr-4">#</th>
                  <th className="py-2 pr-4">{t('code')}</th>
                  <th className="py-2 pr-4">{t('hexCode')}</th>
                  <th className="py-2 pr-4">{t('nameVi')}</th>
                  <th className="py-2 pr-4">{t('nameEn')}</th>
                  <th className="py-2">{tCommon('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-6 text-center text-neutral-500"
                    >
                      {tCommon('loading')}
                    </td>
                  </tr>
                ) : (
                  colors.map((col, idx) => {
                    const vi = col.translations.find((tr) => tr.locale === 'vi');
                    const en = col.translations.find((tr) => tr.locale === 'en');
                    return (
                      <tr key={col.id}>
                        <td className="py-3 pr-4 font-mono text-xs text-neutral-500">
                          {idx + 1}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs font-medium text-neutral-900">
                          {col.code}
                        </td>
                        <td className="py-3 pr-4">
                          <span className="inline-flex items-center gap-2 font-mono text-xs text-neutral-700">
                            <span
                              className="h-5 w-5 rounded-full border border-neutral-300"
                              style={{ backgroundColor: col.hexCode }}
                            />
                            {col.hexCode}
                          </span>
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
                            onClick={() => openEditModal(col)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            {tCommon('edit')}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(col.id)}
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
                    value={colorCode}
                    onChange={(e) => setColorCode(e.target.value)}
                    disabled={Boolean(editing)}
                    placeholder="RED"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('hexCode')}</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      className="h-10 w-14 p-1"
                    />
                    <Input
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>{t('nameVi')}</Label>
                  <Input
                    value={colorVi}
                    onChange={(e) => setColorVi(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('nameEn')}</Label>
                  <Input
                    value={colorEn}
                    onChange={(e) => setColorEn(e.target.value)}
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
