import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coffee,
  CreditCard,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatRupiah, formatTime, shortOrderCode } from '../lib/format';
import { Order, PaymentMethod, UserRole } from '../lib/types';

interface LiveOrdersViewProps {
  role: UserRole;
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  dibayar: { label: 'Dibayar', className: 'bg-emerald-100 text-emerald-800' },
  antrian: { label: 'Antrian', className: 'bg-amber-100 text-amber-800' },
  diproses: { label: 'Diproses', className: 'bg-blue-100 text-blue-800' },
  siap: { label: 'Siap Disajikan', className: 'bg-purple-100 text-purple-800' },
};

export function LiveOrdersView({ role }: LiveOrdersViewProps) {
  const canConfirmPos =
    role === 'owner' || role === 'manager' || role === 'kasir';

  const [queue, setQueue] = useState<Order[]>([]);
  const [pendingPayments, setPendingPayments] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [payMethodMap, setPayMethodMap] = useState<
    Record<string, PaymentMethod>
  >({});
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
      await api.confirmPayment(orderId, method);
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
      <div className="py-16 flex items-center justify-center gap-2 text-espresso-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin" /> Memuat antrian order...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & KPI */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-espresso-900">
            Operasional &amp; Antrian Live
          </h2>
          <p className="text-xs text-espresso-500 flex items-center gap-1 mt-0.5">
            <Clock className="w-3.5 h-3.5" /> Auto-refresh setiap 5 detik
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadData(false)}
          disabled={refreshing}
          className="px-3.5 py-2 rounded-xl bg-white border border-espresso-200 text-xs font-semibold text-espresso-800 hover:bg-espresso-50 flex items-center gap-1.5"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-espresso-100 p-4 shadow-sm">
          <p className="text-xs font-medium text-espresso-500">
            Antrian Barista Aktif
          </p>
          <p className="text-2xl font-bold text-espresso-900 mt-1">
            {queue.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-espresso-100 p-4 shadow-sm">
          <p className="text-xs font-medium text-espresso-500">
            Menunggu Bayar Kasir
          </p>
          <p className="text-2xl font-bold text-amber-700 mt-1">
            {pendingPayments.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-espresso-100 p-4 shadow-sm">
          <p className="text-xs font-medium text-espresso-500">
            Nilai Antrian Aktif
          </p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            {formatRupiah(queue.reduce((sum, o) => sum + o.total, 0))}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Barista Queue */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Coffee className="w-5 h-5 text-espresso-700" />
            <h3 className="font-bold text-base text-espresso-900">
              Antrian Barista ({queue.length})
            </h3>
          </div>

          {queue.length === 0 ? (
            <div className="bg-white rounded-2xl border border-espresso-100 p-8 text-center text-xs text-espresso-500">
              Belum ada pesanan aktif di antrian barista.
            </div>
          ) : (
            <div className="space-y-3">
              {queue.map((order) => {
                const badge = STATUS_BADGE[order.status] ?? {
                  label: order.status,
                  className: 'bg-gray-100 text-gray-800',
                };
                const isBusy = busyId === order.id;

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-espresso-100 p-4 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-espresso-900">
                          {shortOrderCode(order.id)}
                        </span>
                        {order.tableNumber && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-espresso-900 text-[11px] font-bold">
                            Meja {order.tableNumber}
                          </span>
                        )}
                        <span className="text-xs text-espresso-500">
                          {order.customerName || 'Guest'}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-espresso-800 border-y border-espresso-100 py-2.5">
                      {(order.items ?? []).map((item) => (
                        <div key={item.id} className="flex justify-between">
                          <span>
                            <strong>{item.qty}×</strong>{' '}
                            {item.menuName || 'Menu'}
                            {item.note ? (
                              <span className="text-espresso-500">
                                {' '}
                                ({item.note})
                              </span>
                            ) : null}
                          </span>
                          <span className="text-espresso-600">
                            {formatRupiah(item.price * item.qty)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-espresso-500">
                        Bayar {formatTime(order.paidAt)} ·{' '}
                        <strong className="text-espresso-900">
                          {formatRupiah(order.total)}
                        </strong>
                      </span>

                      <div className="flex gap-2">
                        {(order.status === 'dibayar' ||
                          order.status === 'antrian') && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleAdvanceStatus(order.id, 'diproses')
                            }
                            className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60"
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
                            className="px-3.5 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 disabled:opacity-60"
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
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60 flex items-center gap-1"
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
              <CreditCard className="w-5 h-5 text-amber-700" />
              <h3 className="font-bold text-base text-espresso-900">
                Pembayaran Tertunda di Kasir ({pendingPayments.length})
              </h3>
            </div>

            {pendingPayments.length === 0 ? (
              <div className="bg-white rounded-2xl border border-espresso-100 p-8 text-center text-xs text-espresso-500">
                Tidak ada pesanan menunggu konfirmasi pembayaran.
              </div>
            ) : (
              <div className="space-y-3">
                {pendingPayments.map((order) => {
                  const isBusy = busyId === order.id;
                  const selectedMethod = payMethodMap[order.id] ?? 'cash';

                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-sm space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-espresso-900">
                            {shortOrderCode(order.id)}
                          </span>
                          {order.tableNumber && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-espresso-900 text-[11px] font-bold">
                              Meja {order.tableNumber}
                            </span>
                          )}
                          <span className="text-xs text-espresso-600">
                            {order.customerName || 'Guest'}
                          </span>
                        </div>
                        <span className="font-bold text-sm text-espresso-900">
                          {formatRupiah(order.total)}
                        </span>
                      </div>

                      <div className="text-xs text-espresso-600 space-y-0.5">
                        {(order.items ?? []).map((item) => (
                          <div key={item.id}>
                            {item.qty}× {item.menuName || 'Menu'}
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-espresso-100">
                        <select
                          value={selectedMethod}
                          onChange={(e) =>
                            setPayMethodMap((prev) => ({
                              ...prev,
                              [order.id]: e.target.value as PaymentMethod,
                            }))
                          }
                          className="rounded-xl border border-espresso-200 px-2.5 py-1.5 text-xs bg-white"
                        >
                          <option value="cash">Cash (Tunai)</option>
                          <option value="qris">QRIS</option>
                          <option value="debit">Kartu Debit</option>
                          <option value="credit">Kartu Kredit</option>
                          <option value="ewallet">E-Wallet</option>
                        </select>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleVoid(order.id)}
                            className="px-3 py-1.5 rounded-xl border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 disabled:opacity-60 flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleConfirmPayment(order.id)}
                            className="px-3.5 py-1.5 rounded-xl bg-espresso-900 text-white text-xs font-semibold hover:bg-espresso-800 disabled:opacity-60"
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
    </div>
  );
}
