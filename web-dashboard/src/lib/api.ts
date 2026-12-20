import {
  CafeTable,
  LoginResponse,
  MenuCategory,
  MenuItem,
  Order,
  PaymentMethod,
  TableStatus,
  User,
  UserRole,
} from './types';

const TOKEN_STORAGE_KEY = 'cafe_dashboard_token';

function getApiBaseUrl(): string {
  const raw =
    (import.meta.env.VITE_API_URL as string | undefined)?.trim() ||
    'http://localhost:3000/v1';
  const cleaned = raw.replace(/\/+$/, '');
  return cleaned.endsWith('/v1') ? cleaned : `${cleaned}/v1`;
}

export function getCustomerWebUrl(): string {
  return (
    (import.meta.env.VITE_CUSTOMER_URL as string | undefined)?.trim() ||
    'http://localhost:3001'
  ).replace(/\/+$/, '');
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let msg = `Request gagal (${res.status})`;
    try {
      const body = (await res.json()) as { message?: string | string[] };
      if (Array.isArray(body.message)) msg = body.message.join(', ');
      else if (body.message) msg = body.message;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(msg);
  }

  return (await res.json()) as T;
}

export const api = {
  // Auth
  login: (phone: string, pin: string) =>
    apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, pin }),
    }),
  me: () => apiRequest<User>('/auth/me'),

  // Barista & POS Orders
  getBaristaQueue: () => apiRequest<Order[]>('/barista/queue'),
  updateBaristaOrderStatus: (
    orderId: string,
    status: 'diproses' | 'siap' | 'selesai',
  ) =>
    apiRequest<Order>(`/barista/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getPendingPayments: () => apiRequest<Order[]>('/pos/orders/pending-payment'),
  confirmPayment: (orderId: string, method: PaymentMethod) =>
    apiRequest<Order>(`/pos/orders/${orderId}/confirm-payment`, {
      method: 'PATCH',
      body: JSON.stringify({ method }),
    }),
  voidOrder: (orderId: string) =>
    apiRequest<Order>(`/pos/orders/${orderId}/void`, {
      method: 'PATCH',
    }),

  // Tables & QR
  getTables: () => apiRequest<CafeTable[]>('/pos/tables'),
  updateTableStatus: (tableId: string, status: TableStatus) =>
    apiRequest<CafeTable>(`/pos/tables/${tableId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  regenerateTableQr: (tableId: string) =>
    apiRequest<{ id: string; tableId: string; token: string }>(
      `/pos/tables/${tableId}/qr/regenerate`,
      { method: 'POST' },
    ),

  // Menus & Categories
  getCategories: () =>
    apiRequest<MenuCategory[]>('/menus/categories?includeInactive=true'),
  createCategory: (payload: { name: string; sort?: number }) =>
    apiRequest<MenuCategory>('/menus/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMenus: () => apiRequest<MenuItem[]>('/menus?includeInactive=true'),
  createMenu: (payload: {
    categoryId?: string;
    name: string;
    description?: string;
    price: number;
    active?: boolean;
  }) =>
    apiRequest<MenuItem>('/menus', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMenu: (
    id: string,
    payload: Partial<{
      categoryId: string;
      name: string;
      description: string;
      price: number;
      active: boolean;
    }>,
  ) =>
    apiRequest<MenuItem>(`/menus/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Users
  getUsers: () => apiRequest<User[]>('/users'),
  createUser: (payload: {
    name: string;
    role: UserRole;
    phone: string;
    email?: string;
    pin: string;
  }) =>
    apiRequest<User>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUser: (
    id: string,
    payload: Partial<{
      name: string;
      role: UserRole;
      phone: string;
      pin: string;
      active: boolean;
    }>,
  ) =>
    apiRequest<User>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
