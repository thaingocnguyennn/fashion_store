import type { PermissionCode, RoleCode } from '@fashion-store/shared';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  roleCode: RoleCode | string;
  permissions: PermissionCode[];
}

export interface JwtPayload {
  sub: string;
  email: string;
  roleCode: string;
}
