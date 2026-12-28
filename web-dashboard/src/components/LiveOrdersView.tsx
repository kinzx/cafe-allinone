import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coffee,
  CreditCard,
  Loader2,
  Printer,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatRupiah, formatTime, shortOrderCode } from '../lib/format';
import { getPrinterSettings } from '../lib/settings';
import { Order, PaymentMethod, UserRole } from '../lib/types';
import { LiquidSelect } from './LiquidGlassPickers';
import {
  ThermalReceiptData,
  ThermalReceiptModal,
} from './ThermalReceiptModal';

interface LiveOrdersViewProps {
  role: UserRole;
  cashierName?: string;
  onPaymentConfirmed?: (order: Order) => void;
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  dibayar: { label: 'Dibayar', className: 'bg-zinc-200 text-zinc-900' },
  antrian: { label: 'Antrian', className: 'bg-zinc-950 text-white' },
  diproses: {
    label: 'Diproses',
    className: 'bg-zinc-800 text-white ring-1 ring-black/10',
  },
  siap: {
    label: 'Siap Disajikan',
    className: 'bg-white text-zinc-950 border border-zinc-900',
  },
};

export function LiveOrdersView({
  role,
  cashierName = 'Kasir',
  onPaymentConfirmed,
}: LiveOrdersViewProps) {
  const canConfirmPos =
    role === 'owner' ||
    role === 'manager' ||
    role === 'kasir' ||
    role === 'barista';

  const [queue, setQueue] = useState<Order[]>([]);
  const [pendingPayments, setPendingPayments] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [payMethodMap, setPayMethodMap] = useState<
    Record<string, PaymentMethod>
  >({});
  const [receipt, setReceipt] = useState<{
    data: ThermalReceiptData;
    autoPrint: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const [queueRes, pendingRes] = await Promise.all([
          api.getBaristaQueue(),
          canConfirmPos ? api.getPendingPayments() : Promise.resolve([]),
        ]);
        setQueue(queueRes);
        setPendingPayments(pendingRes);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat antrian');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [canConfirmPos],
  );

  useEffect(() => {
    loadData(false);
    const timer = setInterval(() => loadData(true), 5000);
    return () => clearInterval(timer);
  }, [loadData]);

  const handleAdvanceStatus = async (
    orderId: string,
    nextStatus: 'diproses' | 'siap' | 'selesai',
  ) => {
    setBusyId(orderId);
    setError(null);
    try {
      await api.updateBaristaOrderStatus(orderId, nextStatus);
      await loadData(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal update status');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmPayment = async (orderId: string) => {
    setBusyId(orderId);
    setError(null);
    try {
      const method = payMethodMap[orderId] ?? 'cash';
      const confirmed = await api.confirmPayment(orderId, method);
      const matched = pendingPayments.find((o) => o.id === orderId);
      const mergedOrder: Order = {
        ...confirmed,
        tableNumber: confirmed.tableNumber ?? matched?.tableNumber ?? null,
        customerName: confirmed.customerName ?? matched?.customerName ?? null,
        items: confirmed.items ?? matched?.items,
      };
      onPaymentConfirmed?.(mergedOrder);
      setReceipt({
        data: {
          order: mergedOrder,
          methodLabel: method.toUpperCase(),
          tableLabel: mergedOrder.tableNumber
            ? `Meja ${mergedOrder.tableNumber}`
            : 'Takeaway',
          cashierName,
        },
        autoPrint: getPrinterSettings().autoPrint,
      });
      await loadData(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal konfirmasi bayar');
    } finally {
      setBusyId(null);
    }
  };

  const handleVoid = async (orderId: string) => {
    setBusyId(orderId);
    setError(null);
    try {
      await api.voidOrder(orderId);
      await loadData(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membatalkan order');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-zinc-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memuat
        antrian order...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-950">
            Operasional &amp; Antrian Live
          </h2>
          <p className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
            <Clock className="w-3.5 h-3.5" /> Auto-refresh setiap 5 detik
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadData(false)}
          disabled={refreshing}
          className="px-3.5 py-2 rounded-2xl liquid-pill text-xs font-semibold text-zinc-900 hover:bg-white flex items-center gap-1.5"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="liquid-glass rounded-3xl p-5">
          <p className="text-xs font-medium text-zinc-500">
            Antrian Barista Aktif
          </p>
          <p className="text-2xl font-bold text-zinc-950 mt-1">
            {queue.length}
          </p>
        </div>
        <div className="liquid-glass rounded-3xl p-5">
          <p className="text-xs font-medium text-zinc-500">
            Menunggu Bayar Kasir
          </p>
          <p className="text-2xl font-bold text-zinc-950 mt-1">
            {pendingPayments.length}
          </p>
        </div>
        <div className="liquid-glass-dark text-white rounded-3xl p-5">
          <p className="text-xs font-medium text-zinc-400">
            Nilai Antrian Aktif
          </p>
          <p className="text-2xl font-bold mt-1">
            {formatRupiah(queue.reduce((sum, o) => sum + o.total, 0))}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Barista Queue */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Coffee className="w-5 h-5 text-zinc-900" />
            <h3 className="font-bold text-base text-zinc-950">
              Antrian Barista ({queue.length})
            </h3>
            <span className="text-[11px] text-zinc-500 font-medium">
              · FIFO (terdahulu dulu)
            </span>
          </div>

          {queue.length === 0 ? (
            <div className="liquid-glass rounded-3xl p-8 text-center text-xs text-zinc-500">
              Belum ada pesanan aktif di antrian barista.
            </div>
          ) : (
            <div className="space-y-3">
              {queue.map((order, index) => {
                const badge = STATUS_BADGE[order.status] ?? {
                  label: order.status,
                  className: 'bg-zinc-200 text-zinc-800',
                };
                const isBusy = busyId === order.id;
                const isFirst = index === 0;

                return (
                  <div
                    key={order.id}
                    className={`liquid-glass rounded-3xl p-4 space-y-3 ${
                      isFirst ? 'ring-2 ring-zinc-950/80' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            isFirst
                              ? 'bg-zinc-950 text-white'
                              : 'bg-black/[0.06] text-zinc-700'
                          }`}
                        >
                          {isFirst ? '#1 Prioritas' : `#${index + 1}`}
                        </span>
                        <span className="font-bold text-sm text-zinc-950">
                          {shortOrderCode(order.id)}
                        </span>
                        {order.tableNumber && (
                          <span className="px-2 py-0.5 rounded-full liquid-pill text-zinc-950 text-[11px] font-bold">
                            Meja {order.tableNumber}
                          </span>
                        )}
                        <span className="text-xs text-zinc-500">
                          {order.customerName || 'Guest'}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-zinc-800 border-y border-black/10 py-2.5">
                      {(order.items ?? []).map((item) => (
                        <div key={item.id} className="flex justify-between">
                          <span>
                            <strong>{item.qty}×</strong>{' '}
                            {item.menuName || 'Menu'}
                            {item.note ? (
                              <span className="text-zinc-500">
                                {' '}
                                ({item.note})
                              </span>
                            ) : null}
                          </span>
                          <span className="text-zinc-600">
                            {formatRupiah(item.price * item.qty)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-zinc-500">
                        Pesan {formatTime(order.createdAt)} · Bayar{' '}
                        {formatTime(order.paidAt)} ·{' '}
                        <strong className="text-zinc-950">
                          {formatRupiah(order.total)}
                        </strong>
                      </span>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setReceipt({
                              data: {
                                order,
                                methodLabel:
                                  order.source === 'qr' ? 'QRIS' : 'KASIR',
                                tableLabel: order.tableNumber
                                  ? `Meja ${order.tableNumber}`
                                  : 'Takeaway',
                                cashierName,
                              },
                              autoPrint: false,
                            })
                          }
                          title="Cetak nota"
                          className="px-2.5 py-1.5 rounded-xl liquid-pill text-zinc-900 text-xs font-semibold hover:bg-white inline-flex items-center gap-1"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Nota
                        </button>
                        {(order.status === 'dibayar' ||
                          order.status === 'antrian') && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleAdvanceStatus(order.id, 'diproses')
                            }
                            className="px-3.5 py-1.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
                          >
                            Mulai Proses
                          </button>
                        )}
                        {order.status === 'diproses' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleAdvanceStatus(order.id, 'siap')
                            }
                            className="px-3.5 py-1.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
                          >
                            Tandai Siap
                          </button>
                        )}
                        {order.status === 'siap' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleAdvanceStatus(order.id, 'selesai')
                            }
                            className="px-3.5 py-1.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60 flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Selesai
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Pending Cashier Payments */}
        {canConfirmPos && (
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-zinc-900" />
              <h3 className="font-bold text-base text-zinc-950">
                Pembayaran Tertunda di Kasir ({pendingPayments.length})
              </h3>
            </div>

            {pendingPayments.length === 0 ? (
              <div className="liquid-glass rounded-3xl p-8 text-center text-xs text-zinc-500">
                Tidak ada pesanan menunggu konfirmasi pembayaran.
              </div>
            ) : (
              <div className="space-y-3">
                {pendingPayments.map((order, index) => {
                  const isBusy = busyId === order.id;
                  const selectedMethod = payMethodMap[order.id] ?? 'cash';

                  return (
                    <div
                      key={order.id}
                      className="liquid-glass rounded-3xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-full bg-black/[0.06] text-zinc-700 text-[11px] font-bold">
                            #{index + 1}
                          </span>
                          <span className="font-bold text-sm text-zinc-950">
                            {shortOrderCode(order.id)}
                          </span>
                          {order.tableNumber && (
                            <span className="px-2 py-0.5 rounded-full liquid-pill text-zinc-950 text-[11px] font-bold">
                              Meja {order.tableNumber}
                            </span>
                          )}
                          <span className="text-xs text-zinc-600">
                            {order.customerName || 'Guest'}
                          </span>
                        </div>
                        <span className="font-bold text-sm text-zinc-950">
                          {formatRupiah(order.total)}
                        </span>
                      </div>

                      <div className="text-xs text-zinc-600 space-y-0.5">
                        {(order.items ?? []).map((item) => (
                          <div key={item.id}>
                            {item.qty}× {item.menuName || 'Menu'}
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/10">
                        <LiquidSelect
                          value={selectedMethod}
                          onChange={(val) =>
                            setPayMethodMap((prev) => ({
                              ...prev,
                              [order.id]: val as PaymentMethod,
                            }))
                          }
                          options={[
                            { value: 'cash', label: 'Cash (Tunai)' },
                            { value: 'qris', label: 'QRIS' },
                            { value: 'debit', label: 'Kartu Debit' },
                            { value: 'credit', label: 'Kartu Kredit' },
                            { value: 'ewallet', label: 'E-Wallet' },
                          ]}
                          className="min-w-[140px]"
                          ariaLabel="Metode pembayaran"
                        />

                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleVoid(order.id)}
                            className="px-3 py-1.5 rounded-xl border border-black/15 text-zinc-700 text-xs font-semibold hover:bg-black/5 disabled:opacity-60 flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleConfirmPayment(order.id)}
                            className="px-3.5 py-1.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
                          >
                            Konfirmasi Bayar
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {receipt && (
        <ThermalReceiptModal
          receipt={receipt.data}
          autoPrint={receipt.autoPrint}
          onClose={() => setReceipt(null)}
        />
      )}
    </div>
  );
}
