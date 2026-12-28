export interface TableInfo {
  id: string;
  number: number;
  area: string | null;
  capacity: number;
  status: string;
  isMeetingRoom?: boolean;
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

export interface MenuCategory {
  id: string;
  name: string;
  sort: number;
  active: boolean;
  menus: MenuItem[];
}

export interface TableMenuResponse {
  table: TableInfo;
  categories: MenuCategory[];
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

export interface OrderItem {
  id: string;
  orderId: string;
  menuId: string;
  menuName?: string;
  qty: number;
  price: number;
  note: string | null;
  status: string;
}

export interface OrderResponse {
  id: string;
  tableId: string | null;
  tableNumber?: number | null;
  source: 'qr' | 'kasir';
  customerName: string | null;
  customerPhone: string | null;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  tax: number;
  serviceCharge: number;
  total: number;
  note: string | null;
  createdAt: string;
  paidAt: string | null;
  completedAt: string | null;
  items?: OrderItem[];
}

export interface QrisPaymentResponse {
  paymentId: string;
  gatewayRef: string;
  amount: number;
  mode?: 'midtrans' | 'simulation';
  isSandbox?: boolean;
  qrString: string | null;
  qrCodeUrl?: string | null;
  expiresAt: string;
}

export interface CartItem {
  menu: MenuItem;
  qty: number;
  note: string;
}

export interface OrderFeedback {
  id: string;
  orderId: string;
  tableId: string | null;
  tableNumber: number | null;
  customerName: string | null;
  rating: number;
  comment: string | null;
  createdAt: string;
}
