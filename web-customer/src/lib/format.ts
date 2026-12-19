export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function shortOrderCode(orderId: string): string {
  return `#${orderId.replace(/-/g, '').slice(0, 6).toUpperCase()}`;
}
