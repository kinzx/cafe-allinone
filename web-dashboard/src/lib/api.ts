import {
  AttendanceRecord,
  AuditLogEntry,
  CafeTable,
  CashSession,
  DailyReport,
  Expense,
  FeedbackSummary,
  Ingredient,
  LoginResponse,
  MenuCategory,
  MenuItem,
  MonthlyShiftSummary,
  Order,
  PaymentMethod,
  RecipeItem,
  Shift,
  ShiftRequest,
  ShiftWindow,
  TableStatus,
  User,
  UserRole,
} from './types';

const TOKEN_STORAGE_KEY = 'cafe_dashboard_token';

function isPrivateHost(host: string): boolean {
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    /^192\.168\.\d+\.\d+$/.test(host) ||
    /^10\.\d+\.\d+\.\d+$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(host)
  );
}

function resolveDevHostUrl(rawUrl: string): string {
  if (!import.meta.env.DEV || typeof window === 'undefined') {
    return rawUrl;
  }
  try {
    const parsed = new URL(rawUrl);
    if (isPrivateHost(parsed.hostname) && isPrivateHost(window.location.hostname)) {
      parsed.hostname = window.location.hostname;
      return parsed.toString().replace(/\/+$/, '');
    }
  } catch {
    // ignore malformed URL and fall back to rawUrl
  }
  return rawUrl;
}

function getApiBaseUrl(): string {
  const raw =
    (import.meta.env.VITE_API_URL as string | undefined)?.trim() ||
    'http://localhost:3000/v1';
  const cleaned = resolveDevHostUrl(raw.replace(/\/+$/, ''));
  return cleaned.endsWith('/v1') ? cleaned : `${cleaned}/v1`;
}

export function getCustomerWebUrl(): string {
  const raw = (
    (import.meta.env.VITE_CUSTOMER_URL as string | undefined)?.trim() ||
    'http://localhost:3001'
  ).replace(/\/+$/, '');
  return resolveDevHostUrl(raw);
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

  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export const api = {
  // Auth
  getSetupStatus: () =>
    apiRequest<{ needsSetup: boolean }>('/auth/setup-status'),
  setupOwner: (payload: { name: string; phone: string; pin: string }) =>
    apiRequest<LoginResponse>('/auth/setup-owner', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (phone: string, pin: string) =>
    apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, pin }),
    }),
  me: () => apiRequest<User>('/auth/me'),

  // POS & Barista Orders
  createPosOrder: (payload: {
    tableId?: string;
    customerName?: string;
    paymentMethod: PaymentMethod;
    note?: string;
    items: { menuId: string; qty: number; note?: string }[];
  }) =>
    apiRequest<Order>('/pos/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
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
  createTable: (payload: {
    number: number;
    area?: string;
    capacity?: number;
    isMeetingRoom?: boolean;
  }) =>
    apiRequest<CafeTable>('/pos/tables', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateTable: (
    tableId: string,
    payload: { area?: string; capacity?: number; isMeetingRoom?: boolean },
  ) =>
    apiRequest<CafeTable>(`/pos/tables/${tableId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  removeTable: (tableId: string) =>
    apiRequest<{ id: string; removed: boolean }>(`/pos/tables/${tableId}`, {
      method: 'DELETE',
    }),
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
  getActiveMenus: () => apiRequest<MenuItem[]>('/menus'),
  createMenu: (payload: {
    categoryId?: string;
    name: string;
    description?: string;
    price: number;
    imageUrl?: string;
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
      imageUrl: string | null;
      active: boolean;
    }>,
  ) =>
    apiRequest<MenuItem>(`/menus/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  importMenus: (payload: {
    mode: 'upsert' | 'skip';
    rows: {
      name: string;
      category?: string;
      price: number;
      active?: boolean;
      description?: string;
      imageUrl?: string;
    }[];
  }) =>
    apiRequest<{
      created: number;
      updated: number;
      skipped: number;
      categoriesCreated: number;
      totalProcessed: number;
    }>('/menus/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Cash Sessions & Expenses
  getCurrentCashSession: () =>
    apiRequest<CashSession | null>('/pos/cash-sessions/current'),
  openCashSession: (openingCash: number) =>
    apiRequest<CashSession>('/pos/cash-sessions/open', {
      method: 'POST',
      body: JSON.stringify({ openingCash }),
    }),
  closeCashSession: (id: string, closingCash: number) =>
    apiRequest<CashSession>(`/pos/cash-sessions/${id}/close`, {
      method: 'POST',
      body: JSON.stringify({ closingCash }),
    }),
  getExpenses: () => apiRequest<Expense[]>('/expenses'),
  createExpense: (payload: { category: string; amount: number; note?: string }) =>
    apiRequest<Expense>('/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Stock & Recipes
  getIngredients: () => apiRequest<Ingredient[]>('/ingredients'),
  getStockAlerts: () => apiRequest<Ingredient[]>('/stock/alerts'),
  createIngredient: (payload: {
    name: string;
    unit: string;
    stock?: number;
    minStock?: number;
  }) =>
    apiRequest<Ingredient>('/ingredients', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  recordStockMovement: (
    ingredientId: string,
    payload: {
      type: 'in' | 'out' | 'waste' | 'opname' | 'adjust';
      qty: number;
      note?: string;
    },
  ) =>
    apiRequest<Ingredient>(`/ingredients/${ingredientId}/movements`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getRecipesByMenu: (menuId: string) =>
    apiRequest<RecipeItem[]>(`/recipes/${menuId}`),
  upsertRecipe: (payload: {
    menuId: string;
    ingredientId: string;
    qty: number;
  }) =>
    apiRequest<RecipeItem>('/recipes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Shifts & Attendance
  getShifts: (month?: string) =>
    apiRequest<Shift[]>(month ? `/shifts?month=${encodeURIComponent(month)}` : '/shifts'),
  getShiftWindow: (month: string) =>
    apiRequest<ShiftWindow>(`/shifts/window?month=${encodeURIComponent(month)}`),
  updateShiftWindow: (payload: {
    month: string;
    mode: 'auto' | 'open' | 'closed';
    openAt?: string | null;
    closeAt?: string | null;
  }) =>
    apiRequest<ShiftWindow>('/shifts/window', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getMonthlyShiftSummary: (month: string) =>
    apiRequest<MonthlyShiftSummary>(
      `/shifts/monthly-summary?month=${encodeURIComponent(month)}`,
    ),
  getShiftRequests: (month?: string) =>
    apiRequest<ShiftRequest[]>(
      month
        ? `/shifts/requests?month=${encodeURIComponent(month)}`
        : '/shifts/requests',
    ),
  createShiftRequest: (payload: {
    date: string;
    shiftType: 'pagi' | 'malam' | 'libur';
    note?: string;
  }) =>
    apiRequest<ShiftRequest>('/shifts/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteShiftRequest: (id: string) =>
    apiRequest<{ id: string; deleted: boolean }>(`/shifts/requests/${id}`, {
      method: 'DELETE',
    }),
  createShift: (payload: {
    date: string;
    type: 'pagi' | 'malam';
    slotCount: number;
    startTime: string;
    endTime: string;
  }) =>
    apiRequest<Shift>('/shifts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  assignShiftUser: (shiftId: string, userId: string) =>
    apiRequest<{ assigned: boolean }>(`/shifts/${shiftId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),
  getAttendanceQrConfig: () =>
    apiRequest<{
      cafeLat: number | null;
      cafeLng: number | null;
      radiusMeters: number;
      qrToken: string;
      requireQrGps: boolean;
      updatedAt: string;
    }>('/attendance/qr-config'),
  updateAttendanceQrConfig: (payload: {
    cafeLat?: number | null;
    cafeLng?: number | null;
    radiusMeters?: number;
    requireQrGps?: boolean;
  }) =>
    apiRequest<{
      cafeLat: number | null;
      cafeLng: number | null;
      radiusMeters: number;
      qrToken: string;
      requireQrGps: boolean;
      updatedAt: string;
    }>('/attendance/qr-config', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  regenerateAttendanceQrToken: () =>
    apiRequest<{
      cafeLat: number | null;
      cafeLng: number | null;
      radiusMeters: number;
      qrToken: string;
      requireQrGps: boolean;
      updatedAt: string;
    }>('/attendance/qr-config/regenerate', {
      method: 'POST',
    }),
  getAttendance: (month?: string) =>
    apiRequest<AttendanceRecord[]>(
      month
        ? `/attendance?month=${encodeURIComponent(month)}`
        : '/attendance',
    ),
  clockIn: (note?: string) =>
    apiRequest<AttendanceRecord>('/attendance/clock-in', {
      method: 'POST',
      body: JSON.stringify({ ...(note ? { note } : {}) }),
    }),
  clockOut: (note?: string) =>
    apiRequest<AttendanceRecord>('/attendance/clock-out', {
      method: 'POST',
      body: JSON.stringify({ ...(note ? { note } : {}) }),
    }),

  // Reports
  getDailyReport: (date?: string) =>
    apiRequest<DailyReport>(
      date ? `/reports/daily?date=${encodeURIComponent(date)}` : '/reports/daily',
    ),

  // Audit Logs
  getAuditLogs: (limit = 100) =>
    apiRequest<AuditLogEntry[]>(`/audit-logs?limit=${limit}`),

  // Customer Feedback (Kritik & Saran)
  getFeedback: (limit = 100) =>
    apiRequest<FeedbackSummary>(`/feedback?limit=${limit}`),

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
  deleteUser: (id: string) =>
    apiRequest<{ id: string; deleted: boolean }>(`/users/${id}`, {
      method: 'DELETE',
    }),
};
