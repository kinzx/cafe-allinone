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
