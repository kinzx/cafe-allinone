'use client';

import { useState } from 'react';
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

  if (!open) return null;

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
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center">
      <div className="w-full max-w-lg max-h-[92vh] bg-white rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-espresso-100 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-2 text-espresso-800 font-semibold text-sm hover:text-espresso-600"
          >
            <ArrowLeft className="w-5 h-5" />
            Keranjang · Meja {tableNumber}
          </button>
          <span className="text-xs font-medium text-espresso-500">
            {items.reduce((sum, i) => sum + i.qty, 0)} item
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {items.length === 0 ? (
            <p className="text-center text-sm text-espresso-500 py-10">
              Keranjang masih kosong.
            </p>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.menu.id}
                    className="p-3.5 rounded-2xl bg-espresso-50/70 border border-espresso-100 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-sm text-espresso-900">
                          {item.menu.name}
                        </p>
                        <p className="text-xs text-espresso-600 mt-0.5">
                          {formatRupiah(item.menu.price)} × {item.qty} ={' '}
                          <span className="font-semibold text-espresso-900">
                            {formatRupiah(item.menu.price * item.qty)}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 bg-white rounded-xl border border-espresso-200 p-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.menu.id, -1)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-espresso-700 hover:bg-espresso-50"
                          aria-label="Kurangi jumlah"
                        >
                          {item.qty === 1 ? (
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                          ) : (
                            <Minus className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <span className="w-6 text-center text-xs font-bold">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.menu.id, 1)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-espresso-700 hover:bg-espresso-50"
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
                      className="w-full rounded-xl bg-white border border-espresso-200/80 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-espresso-500"
                    />
                  </div>
                ))}
              </div>

              {/* Customer info */}
              <div className="space-y-3 pt-2 border-t border-espresso-100">
                <div>
                  <label className="block text-xs font-semibold text-espresso-700 mb-1">
                    Nama panggilan <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Budi"
                    className="w-full rounded-xl border border-espresso-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-espresso-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-espresso-700 mb-1">
                    No. HP (opsional)
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full rounded-xl border border-espresso-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-espresso-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-espresso-700 mb-1">
                    Catatan pesanan (opsional)
                  </label>
                  <input
                    type="text"
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    placeholder="Mis: antar bersamaan"
                    className="w-full rounded-xl border border-espresso-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-espresso-500"
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="p-4 rounded-2xl bg-espresso-50 border border-espresso-100 space-y-1.5 text-sm">
                <div className="flex justify-between text-espresso-600">
                  <span>Subtotal</span>
                  <span>{formatRupiah(subtotal)}</span>
                </div>
                <div className="flex justify-between font-bold text-base text-espresso-900 pt-1.5 border-t border-espresso-200/70">
                  <span>Total Bayar</span>
                  <span>{formatRupiah(subtotal)}</span>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        {items.length > 0 && (
          <div className="p-4 border-t border-espresso-100 bg-white space-y-2.5">
            <button
              type="button"
              disabled={submittingMode !== null}
              onClick={() => handleCheckout('qris')}
              className="w-full py-3 rounded-2xl bg-espresso-900 text-white font-semibold text-sm hover:bg-espresso-800 disabled:opacity-60 transition flex items-center justify-center gap-2"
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
              className="w-full py-3 rounded-2xl bg-amber-100 text-espresso-900 font-semibold text-sm hover:bg-amber-200 disabled:opacity-60 transition flex items-center justify-center gap-2"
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
