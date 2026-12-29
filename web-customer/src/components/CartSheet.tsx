'use client';

import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  Store,
  Trash2,
} from 'lucide-react';
import { formatRupiah } from '@/lib/format';
import { CartItem } from '@/lib/types';

interface CartSheetProps {
  open: boolean;
  tableNumber: number;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (menuId: string, delta: number) => void;
  onUpdateNote: (menuId: string, note: string) => void;
  onSubmitOrder: (options: {
    customerName: string;
    customerPhone: string;
    note: string;
    paymentMode: 'qris' | 'kasir';
  }) => Promise<void>;
}

export function CartSheet({
  open,
  tableNumber,
  items,
  onClose,
  onUpdateQty,
  onUpdateNote,
  onSubmitOrder,
}: CartSheetProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [submittingMode, setSubmittingMode] = useState<'qris' | 'kasir' | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      return;
    }
    if (rendered) {
      setClosing(true);
      const timer = setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 220);
      return () => clearTimeout(timer);
    }
  }, [open, rendered]);

  if (!rendered) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.menu.price * item.qty,
    0,
  );

  const handleCheckout = async (paymentMode: 'qris' | 'kasir') => {
    const trimmedName = customerName.trim();
    if (!trimmedName) {
      setError('Mohon isi nama panggilan Anda terlebih dahulu.');
      return;
    }
    setError(null);
    setSubmittingMode(paymentMode);
    try {
      await onSubmitOrder({
        customerName: trimmedName,
        customerPhone: customerPhone.trim(),
        note: orderNote.trim(),
        paymentMode,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal membuat pesanan. Coba lagi.',
      );
      setSubmittingMode(null);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center ${
        closing ? 'anim-backdrop-out pointer-events-none' : 'anim-backdrop-in'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-lg max-h-[92vh] liquid-glass rounded-t-[2rem] sm:rounded-[2rem] flex flex-col overflow-hidden will-change-transform ${
          closing ? 'anim-sheet-out' : 'anim-sheet-in'
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-black/10 flex items-center justify-between bg-white/45">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-2 text-zinc-950 font-semibold text-sm hover:text-zinc-600"
          >
            <ArrowLeft className="w-5 h-5" />
            Keranjang · Meja {tableNumber}
          </button>
          <span className="text-xs font-medium text-zinc-500">
            {items.reduce((sum, i) => sum + i.qty, 0)} item
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {items.length === 0 ? (
            <p className="text-center text-sm text-zinc-500 py-10">
              Keranjang masih kosong.
            </p>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.menu.id}
                    className="p-3.5 rounded-2xl bg-white/75 border border-black/[0.08] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-sm text-zinc-950">
                          {item.menu.name}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {formatRupiah(item.menu.price)} × {item.qty} ={' '}
                          <span className="font-semibold text-zinc-950">
                            {formatRupiah(item.menu.price * item.qty)}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 bg-zinc-100/90 rounded-xl border border-black/10 p-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.menu.id, -1)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-800 hover:bg-white"
                          aria-label="Kurangi jumlah"
                        >
                          {item.qty === 1 ? (
                            <Trash2 className="w-3.5 h-3.5 text-zinc-600" />
                          ) : (
                            <Minus className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <span className="w-6 text-center text-xs font-bold text-zinc-950">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.menu.id, 1)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center bg-zinc-950 text-white"
                          aria-label="Tambah jumlah"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={item.note}
                      onChange={(e) =>
                        onUpdateNote(item.menu.id, e.target.value)
                      }
                      placeholder="Catatan item (mis: less sugar, extra ice)"
                      className="w-full rounded-xl bg-white/90 border border-black/10 px-3 py-1.5 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                ))}
              </div>

              {/* Customer info */}
              <div className="space-y-3 pt-2 border-t border-black/10">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Nama panggilan <span className="text-zinc-950">*</span>
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Budi"
                    className="w-full rounded-xl bg-white/85 border border-black/10 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    No. HP (opsional)
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full rounded-xl bg-white/85 border border-black/10 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Catatan pesanan (opsional)
                  </label>
                  <input
                    type="text"
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    placeholder="Mis: antar bersamaan"
                    className="w-full rounded-xl bg-white/85 border border-black/10 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="p-4 rounded-2xl bg-black/[0.03] border border-black/[0.08] space-y-1.5 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal</span>
                  <span>{formatRupiah(subtotal)}</span>
                </div>
                <div className="flex justify-between font-bold text-base text-zinc-950 pt-1.5 border-t border-black/10">
                  <span>Total Bayar</span>
                  <span>{formatRupiah(subtotal)}</span>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-zinc-950 text-white text-xs anim-expand">
                  {error}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        {items.length > 0 && (
          <div className="p-4 border-t border-black/10 bg-white/60 backdrop-blur-xl space-y-2.5">
            <button
              type="button"
              disabled={submittingMode !== null}
              onClick={() => handleCheckout('qris')}
              className="w-full py-3.5 rounded-2xl liquid-glass-dark text-white font-semibold text-sm hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-60 transition-all duration-150 flex items-center justify-center gap-2"
            >
              {submittingMode === 'qris' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CreditCard className="w-4 h-4" />
              )}
              Bayar QRIS Online · {formatRupiah(subtotal)}
            </button>

            <button
              type="button"
              disabled={submittingMode !== null}
              onClick={() => handleCheckout('kasir')}
              className="w-full py-3 rounded-2xl liquid-pill text-zinc-950 font-semibold text-sm hover:bg-white active:scale-[0.98] disabled:opacity-60 transition-all duration-150 flex items-center justify-center gap-2"
            >
              {submittingMode === 'kasir' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Store className="w-4 h-4" />
              )}
              Bayar di Kasir
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
