'use client';

import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAdminUser } from '@/components/admin-user-context';

export default function AdminDashboardPage() {
  const t = useTranslations('admin.dashboard');
  const user = useAdminUser();

  if (!user) return null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('welcome', { name: user.fullName })}</CardTitle>
          <CardDescription>{t('phase1Summary')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm font-medium text-neutral-500">
              {t('roleLabel')}
            </p>
            <Badge className="mt-1">{user.roleCode}</Badge>
          </div>

          <div>
            <p className="text-sm font-medium text-neutral-500">
              {t('permissionsLabel')}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {user.permissions.map((perm) => (
                <Badge key={perm} variant="outline">
                  {perm}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
