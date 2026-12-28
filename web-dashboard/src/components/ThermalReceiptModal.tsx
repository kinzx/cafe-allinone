import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { formatRupiah, shortOrderCode } from '../lib/format';
import { getPrinterSettings } from '../lib/settings';
import { Order } from '../lib/types';

export interface ThermalReceiptData {
  order: Order;
  methodLabel: string;
  tableLabel: string;
  cashierName: string;
  cashPaid?: number;
  change?: number;
}

interface ThermalReceiptModalProps {
  receipt: ThermalReceiptData;
  onClose: () => void;
  autoPrint?: boolean;
}

export function ThermalReceiptModal({
  receipt,
  onClose,
  autoPrint = false,
}: ThermalReceiptModalProps) {
  const printerPrefs = getPrinterSettings();

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--receipt-width',
      printerPrefs.paperSize,
    );
    if (!autoPrint) return;
    const timer = window.setTimeout(() => {
      window.print();
    }, 260);
    return () => window.clearTimeout(timer);
  }, [autoPrint, printerPrefs.paperSize]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 !m-0 z-[9998] bg-black/55 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm liquid-glass rounded-[2rem] p-6 space-y-4 relative animate-modal-in">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-xl text-zinc-500 hover:bg-black/5"
          aria-label="Tutup struk"
        >
          <X className="w-5 h-5" />
        </button>

        <div
          id="thermal-receipt"
          style={{
            maxWidth: printerPrefs.paperSize === '80mm' ? '300px' : '240px',
          }}
          className="mx-auto bg-white rounded-2xl border border-black/10 p-4 font-mono text-xs text-black space-y-2"
        >
          <div className="text-center border-b border-dashed border-black/30 pb-2">
            <p className="font-bold text-sm">
              {printerPrefs.storeName || 'CAFE ALL-IN-ONE'}
            </p>
            {printerPrefs.storeAddress && (
              <p className="text-[10px]">{printerPrefs.storeAddress}</p>
            )}
            <p className="text-[10px]">
              {new Date(receipt.order.createdAt).toLocaleString('id-ID')}
            </p>
          </div>

          <div className="text-[11px] space-y-0.5 border-b border-dashed border-black/30 pb-2">
            <div className="flex justify-between gap-2">
              <span>Order: {shortOrderCode(receipt.order.id)}</span>
              <span>{receipt.tableLabel}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Kasir: {receipt.cashierName}</span>
              <span>{receipt.methodLabel}</span>
            </div>
            {receipt.order.customerName && (
              <div>Cust: {receipt.order.customerName}</div>
            )}
          </div>

          <div className="space-y-1 border-b border-dashed border-black/30 pb-2">
            {(receipt.order.items ?? []).map((item) => (
              <div key={item.id}>
                <div>
                  {item.menuName || 'Menu'}
                  {item.note ? ` (${item.note})` : ''}
                </div>
                <div className="flex justify-between text-[11px]">
                  <span>
                    {item.qty} x {formatRupiah(item.price)}
                  </span>
                  <span>{formatRupiah(item.price * item.qty)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-0.5 font-bold">
            <div className="flex justify-between">
              <span>TOTAL</span>
              <span>{formatRupiah(receipt.order.total)}</span>
            </div>
            {receipt.cashPaid !== undefined && (
              <>
                <div className="flex justify-between font-normal text-[11px]">
                  <span>Tunai</span>
                  <span>{formatRupiah(receipt.cashPaid)}</span>
                </div>
                <div className="flex justify-between font-normal text-[11px]">
                  <span>Kembalian</span>
                  <span>{formatRupiah(receipt.change ?? 0)}</span>
                </div>
              </>
            )}
          </div>

          <p className="text-center text-[10px] pt-2 border-t border-dashed border-black/30">
            {printerPrefs.receiptFooter || 'Terima kasih atas kunjungan Anda'}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 py-2.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Cetak Struk {printerPrefs.paperSize}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl liquid-pill text-zinc-900 text-xs font-semibold hover:bg-white"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
