import type { PermissionCode, RoleCode, SupportedLocale } from '@fashion-store/shared';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  roleCode: RoleCode | string;
  permissions: PermissionCode[];
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { locale?: SupportedLocale; retry?: boolean } = {},
): Promise<T> {
  const { locale = 'vi', retry = true, headers, ...rest } = options;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'Accept-Language': locale,
      ...headers,
    },
  });

  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });

    if (refreshRes.ok) {
      return request<T>(path, { ...options, retry: false });
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : body?.message || `Request failed (${res.status})`;
    throw new ApiError(res.status, message);
  }

  return res.json() as Promise<T>;
}

export const apiClient = {
  get: <T>(path: string, locale?: SupportedLocale) =>
    request<T>(path, { method: 'GET', locale }),

  post: <T>(path: string, data?: unknown, locale?: SupportedLocale) =>
    request<T>(path, {
      method: 'POST',
      body: data !== undefined ? JSON.stringify(data) : undefined,
      locale,
    }),

  patch: <T>(path: string, data?: unknown, locale?: SupportedLocale) =>
    request<T>(path, {
      method: 'PATCH',
      body: data !== undefined ? JSON.stringify(data) : undefined,
      locale,
    }),

  delete: <T>(path: string, locale?: SupportedLocale) =>
    request<T>(path, { method: 'DELETE', locale }),

  upload: async (
    path: string,
    file: File,
    locale: SupportedLocale = 'vi',
    retry = true,
  ): Promise<{ url: string; storage: 'supabase' | 'local' }> => {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Accept-Language': locale,
      },
      body: formData,
    });

    if (res.status === 401 && retry) {
      const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });

      if (refreshRes.ok) {
        return apiClient.upload(path, file, locale, false);
      }
    }

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new ApiError(res.status, body?.message || 'Upload failed');
    }

    return res.json() as Promise<{ url: string; storage: 'supabase' | 'local' }>;
  },
};
