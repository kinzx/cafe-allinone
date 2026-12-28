export type UserRole = 'owner' | 'manager' | 'kasir' | 'barista';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  phone: string | null;
  email?: string | null;
  active: boolean;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export type TableStatus =
  | 'kosong'
  | 'terisi'
  | 'menunggu_konfirmasi'
  | 'menunggu_bayar'
  | 'selesai';

export interface CafeTable {
  id: string;
  number: number;
  area: string | null;
  capacity: number;
  status: TableStatus;
  isMeetingRoom: boolean;
  active: boolean;
  qrToken: string | null;
}

export interface MenuCategory {
  id: string;
  name: string;
  sort: number;
  active: boolean;
}

export interface MenuItem {
  id: string;
  categoryId: string | null;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  active: boolean;
}

export type OrderStatus =
  | 'draft'
  | 'menunggu_pembayaran'
  | 'dibayar'
  | 'antrian'
  | 'diproses'
  | 'siap'
  | 'selesai'
  | 'dibatalkan'
  | 'kedaluwarsa'
  | 'refund';

export type PaymentMethod = 'cash' | 'qris' | 'debit' | 'credit' | 'ewallet';

export interface OrderItem {
  id: string;
  menuId: string;
  menuName?: string;
  qty: number;
  price: number;
  note: string | null;
  status: string;
}

export interface Order {
  id: string;
  tableId: string | null;
  tableNumber?: number | null;
  source: 'qr' | 'kasir';
  customerName: string | null;
  customerPhone: string | null;
  status: OrderStatus;
  subtotal: number;
  total: number;
  note: string | null;
  createdAt: string;
  paidAt: string | null;
  items?: OrderItem[];
}

export interface CashSession {
  id: string;
  userId: string | null;
  shiftId: string | null;
  openingCash: number;
  closingCash: number;
  expectedCash: number;
  diff: number;
  openedAt: string;
  closedAt: string | null;
  expected?: number;
  actual?: number;
}

export interface Expense {
  id: string;
  category: string | null;
  amount: number;
  note: string | null;
  createdBy: string | null;
  createdAt: string;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  stock: number;
  minStock: number;
  isLow: boolean;
  active: boolean;
}

export interface RecipeItem {
  id: string;
  menuId: string;
  ingredientId: string;
  ingredientName?: string;
  unit?: string;
  qty: number;
}

export interface ShiftAssignment {
  userId: string;
  name: string;
  role: string;
}

export interface Shift {
  id: string;
  date: string;
  type: 'pagi' | 'malam';
  slotCount: number;
  startTime: string;
  endTime: string;
  assignments: ShiftAssignment[];
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName?: string;
  userRole?: string;
  shiftId: string | null;
  shiftDate?: string | null;
  shiftType?: 'pagi' | 'malam' | null;
  clockIn: string | null;
  clockOut: string | null;
  lateMinutes: number;
  overtimeMinutes: number;
  note: string | null;
}

export interface ShiftWindow {
  month: string;
  mode: 'auto' | 'open' | 'closed';
  openAt: string | null;
  closeAt: string | null;
  isOpen: boolean;
  isPastMonth?: boolean;
  recommendedMonth?: string;
  openMonths?: string[];
  reason: string;
}

export interface ShiftRequest {
  id: string;
  userId: string;
  userName: string | null;
  userRole: string | null;
  date: string;
  shiftType: 'pagi' | 'malam' | 'libur';
  status: 'pending' | 'approved' | 'rejected';
  note: string | null;
  createdAt: string;
}

export interface MonthlyShiftParticipant {
  userId: string;
  name: string;
  role: string;
  pagiCount: number;
  malamCount: number;
  liburCount: number;
  attendanceCount: number;
  lastFilledAt: string | null;
  entries: {
    date: string;
    shiftType: 'pagi' | 'malam' | 'libur';
    source: 'shift' | 'request';
  }[];
}

export interface MonthlyShiftSummary {
  month: string;
  window: ShiftWindow;
  participants: MonthlyShiftParticipant[];
}

export interface DailyReport {
  date: string;
  transactions: number;
  grossRevenue: number;
  totalExpenses: number;
  netRevenue: number;
  cashDiffTotal: number;
  closedSessions: number;
  paymentsByMethod: { method: string; count: number; total: number }[];
  topMenus: { menuId: string; name: string; qtySold: number; revenue: number }[];
}

export interface AuditLogEntry {
  id: string;
  userId: string | null;
  userName: string | null;
  action: string;
  entity: string | null;
  entityId: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  createdAt: string;
}

export interface FeedbackItem {
  id: string;
  orderId: string;
  tableId: string | null;
  tableNumber: number | null;
  customerName: string | null;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface FeedbackSummary {
  total: number;
  averageRating: number;
  breakdown: Record<number, number>;
  items: FeedbackItem[];
}
