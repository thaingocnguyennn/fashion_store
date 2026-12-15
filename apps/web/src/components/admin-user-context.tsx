'use client';

import React, { createContext, useContext } from 'react';
import type { AuthUser } from '@/lib/api';

const AdminUserContext = createContext<AuthUser | null>(null);

export function AdminUserProvider({
  user,
  children,
}: {
  user: AuthUser;
  children: React.ReactNode;
}) {
  return (
    <AdminUserContext.Provider value={user}>
      {children}
    </AdminUserContext.Provider>
  );
}

export function useAdminUser() {
  return useContext(AdminUserContext);
}
