export type OrderSource = 'qr' | 'kasir';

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

export type OrderItemStatus =
  'antrian' | 'diproses' | 'siap' | 'selesai' | 'batal';

export type PaymentMethod = 'cash' | 'qris' | 'debit' | 'credit' | 'ewallet';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refund';

export interface OrderItemEntity {
  id: string;
  orderId: string;
  menuId: string;
  menuName?: string;
  qty: number;
  price: number;
  note: string | null;
  status: OrderItemStatus;
}

export interface OrderEntity {
  id: string;
  tableId: string | null;
  tableNumber?: number | null;
  source: OrderSource;
  customerName: string | null;
  customerPhone: string | null;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  tax: number;
  serviceCharge: number;
  total: number;
  note: string | null;
  createdBy: string | null;
  createdAt: Date;
  paidAt: Date | null;
  completedAt: Date | null;
  items?: OrderItemEntity[];
}

export interface PaymentEntity {
  id: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  gatewayRef: string | null;
  paidAt: Date | null;
  createdAt: Date;
}
