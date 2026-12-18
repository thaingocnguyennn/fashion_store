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

interface SizeItem {
  id: string;
  code: string;
  sortOrder: number;
}

export default function SizesPage() {
  const t = useTranslations('admin.masterData');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [sizes, setSizes] = useState<SizeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SizeItem | null>(null);
  const [sizeCode, setSizeCode] = useState('');
  const [sizeOrder, setSizeOrder] = useState('0');
  const [saving, setSaving] = useState(false);

  const loadSizes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<SizeItem[]>('/master-data/sizes', locale);
      setSizes(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load sizes');
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    loadSizes();
  }, [loadSizes]);

  const openCreateModal = () => {
    setEditing(null);
    setSizeCode('');
    setSizeOrder('0');
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: SizeItem) => {
    setEditing(item);
    setSizeCode(item.code);
    setSizeOrder(String(item.sortOrder));
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const payload = {
      code: sizeCode.trim(),
      sortOrder: Number(sizeOrder) || 0,
    };

    try {
      if (editing) {
        await apiClient.patch(
          `/master-data/sizes/${editing.id}`,
          payload,
          locale,
        );
      } else {
        await apiClient.post('/master-data/sizes', payload, locale);
      }
      setModalOpen(false);
      loadSizes();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save size');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await apiClient.delete(`/master-data/sizes/${id}`, locale);
      loadSizes();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{t('sizes')}</h1>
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
          <CardTitle>{t('sizes')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500">
                  <th className="w-14 py-2 pr-4">#</th>
                  <th className="py-2 pr-4">{t('code')}</th>
                  <th className="py-2 pr-4">{t('sortOrder')}</th>
                  <th className="py-2">{tCommon('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {loading ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-6 text-center text-neutral-500"
                    >
                      {tCommon('loading')}
                    </td>
                  </tr>
                ) : (
                  sizes.map((s, idx) => (
                    <tr key={s.id}>
                      <td className="py-3 pr-4 font-mono text-xs text-neutral-500">
                        {idx + 1}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge>{s.code}</Badge>
                      </td>
                      <td className="py-3 pr-4 text-neutral-600">
                        {s.sortOrder}
                      </td>
                      <td className="flex items-center gap-2 py-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditModal(s)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          {tCommon('edit')}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(s.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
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
                    value={sizeCode}
                    onChange={(e) => setSizeCode(e.target.value)}
                    placeholder="3XL"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('sortOrder')}</Label>
                  <Input
                    type="number"
                    value={sizeOrder}
                    onChange={(e) => setSizeOrder(e.target.value)}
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
