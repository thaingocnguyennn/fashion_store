'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import type { SupportedLocale } from '@fashion-store/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, apiClient } from '@/lib/api';

interface CategoryItem {
  id: string;
  sortOrder: number;
  isActive: boolean;
  localizedName: string;
  translations: { locale: 'vi' | 'en'; name: string; slug: string }[];
}

export default function CategoriesPage() {
  const t = useTranslations('admin.masterData');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [catViName, setCatViName] = useState('');
  const [catViSlug, setCatViSlug] = useState('');
  const [catEnName, setCatEnName] = useState('');
  const [catEnSlug, setCatEnSlug] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<CategoryItem[]>(
        '/master-data/categories',
        locale,
      );
      setCategories(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to load categories',
      );
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreateModal = () => {
    setEditing(null);
    setCatViName('');
    setCatViSlug('');
    setCatEnName('');
    setCatEnSlug('');
    setSortOrder('0');
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: CategoryItem) => {
    const vi = item.translations.find((tr) => tr.locale === 'vi');
    const en = item.translations.find((tr) => tr.locale === 'en');
    setEditing(item);
    setCatViName(vi?.name ?? '');
    setCatViSlug(vi?.slug ?? '');
    setCatEnName(en?.name ?? '');
    setCatEnSlug(en?.slug ?? '');
    setSortOrder(String(item.sortOrder ?? 0));
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const payload = {
      sortOrder: Number(sortOrder) || 0,
      translations: [
        { locale: 'vi', name: catViName.trim(), slug: catViSlug.trim() },
        { locale: 'en', name: catEnName.trim(), slug: catEnSlug.trim() },
      ],
    };

    try {
      if (editing) {
        await apiClient.patch(
          `/master-data/categories/${editing.id}`,
          payload,
          locale,
        );
      } else {
        await apiClient.post('/master-data/categories', payload, locale);
      }
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to save category',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await apiClient.delete(`/master-data/categories/${id}`, locale);
      loadCategories();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            {t('categories')}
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
          <CardTitle>{t('categories')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500">
                  <th className="w-14 py-2 pr-4">#</th>
                  <th className="py-2 pr-4">{t('nameVi')}</th>
                  <th className="py-2 pr-4">{t('slugVi')}</th>
                  <th className="py-2 pr-4">{t('nameEn')}</th>
                  <th className="py-2 pr-4">{t('slugEn')}</th>
                  <th className="py-2 pr-4">{t('sortOrder')}</th>
                  <th className="py-2">{tCommon('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-6 text-center text-neutral-500"
                    >
                      {tCommon('loading')}
                    </td>
                  </tr>
                ) : (
                  categories.map((c, idx) => {
                    const vi = c.translations.find((tr) => tr.locale === 'vi');
                    const en = c.translations.find((tr) => tr.locale === 'en');
                    return (
                      <tr key={c.id}>
                        <td className="py-3 pr-4 font-mono text-xs text-neutral-500">
                          {idx + 1}
                        </td>
                        <td className="py-3 pr-4 font-medium text-neutral-900">
                          {vi?.name ?? '—'}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="outline">{vi?.slug ?? '—'}</Badge>
                        </td>
                        <td className="py-3 pr-4 font-medium text-neutral-900">
                          {en?.name ?? '—'}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="outline">{en?.slug ?? '—'}</Badge>
                        </td>
                        <td className="py-3 pr-4 text-neutral-600">
                          {c.sortOrder}
                        </td>
                        <td className="flex items-center gap-2 py-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(c)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            {tCommon('edit')}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(c.id)}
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
                  <Label>{t('nameVi')}</Label>
                  <Input
                    value={catViName}
                    onChange={(e) => setCatViName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('slugVi')}</Label>
                  <Input
                    value={catViSlug}
                    onChange={(e) => setCatViSlug(e.target.value)}
                    placeholder="ao-thun"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('nameEn')}</Label>
                  <Input
                    value={catEnName}
                    onChange={(e) => setCatEnName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('slugEn')}</Label>
                  <Input
                    value={catEnSlug}
                    onChange={(e) => setCatEnSlug(e.target.value)}
                    placeholder="t-shirts"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('sortOrder')}</Label>
                  <Input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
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
