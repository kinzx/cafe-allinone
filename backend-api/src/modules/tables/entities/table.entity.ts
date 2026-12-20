export type TableStatus =
  'kosong' | 'terisi' | 'menunggu_konfirmasi' | 'menunggu_bayar' | 'selesai';

export interface TableEntity {
  id: string;
  number: number;
  area: string | null;
  capacity: number;
  status: TableStatus;
  isMeetingRoom: boolean;
  active: boolean;
  qrToken: string | null;
  createdAt: Date;
}

export interface QrCodeEntity {
  id: string;
  tableId: string;
  token: string;
  active: boolean;
  createdAt: Date;
}
