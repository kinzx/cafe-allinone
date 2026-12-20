'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Coffee,
  CreditCard,
  Loader2,
  RefreshCw,
  Store,
  XCircle,
} from 'lucide-react';
import {
  cancelQrOrder,
  fetchOrderStatus,
  initiateQrisPayment,
} from '@/lib/api';
import { formatRupiah, shortOrderCode } from '@/lib/format';
import {
  OrderResponse,
  OrderStatus,
  QrisPaymentResponse,
} from '@/lib/types';

const PROGRESS_STEPS: { key: OrderStatus; label: string; desc: string }[] = [
  {
    key: 'antrian',
    label: 'Dibayar & Masuk Antrian',
    desc: 'Pembayaran diterima, menunggu barista',
  },
  {
    key: 'diproses',
    label: 'Sedang Dibuat',
    desc: 'Barista sedang menyiapkan pesanan Anda',
  },
  {
    key: 'siap',
    label: 'Siap Disajikan',
    desc: 'Pesanan siap diantar ke meja Anda',
  },
  {
    key: 'selesai',
    label: 'Selesai',
    desc: 'Selamat menikmati!',
  },
];

const STEP_RANK: Record<OrderStatus, number> = {
  draft: -1,
  menunggu_pembayaran: -1,
  dibayar: 0,
  antrian: 0,
  diproses: 1,
  siap: 2,
  selesai: 3,
  dibatalkan: -2,
  kedaluwarsa: -2,
  refund: -2,
};

const TERMINAL_STATUSES: OrderStatus[] = [
  'selesai',
  'dibatalkan',
  'kedaluwarsa',
  'refund',
];

export default function OrderStatusPage({
  params,
}: {
  params: { token: string; orderId: string };
}) {
  const { token, orderId } = params;
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode');

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [qris, setQris] = useState<QrisPaymentResponse | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const res = await fetchOrderStatus(token, orderId);
        setOrder(res);
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Gagal memuat status pesanan.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, orderId],
  );

  // Restore QRIS payload if initiated during checkout
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(`qris:${orderId}`);
      if (saved) {
        setQris(JSON.parse(saved) as QrisPaymentResponse);
      }
    } catch {
      // ignore storage errors
    }
  }, [orderId]);

  // Render QR code image when qris changes (supports Midtrans qrCodeUrl or qrString)
  useEffect(() => {
    if (!qris) {
      setQrDataUrl(null);
      return;
    }
    if (qris.qrString) {
      QRCode.toDataURL(qris.qrString, { width: 220, margin: 1 })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(qris.qrCodeUrl ?? null));
      return;
    }
    setQrDataUrl(qris.qrCodeUrl ?? null);
  }, [qris]);

  // Initial load + auto-poll every 5 seconds while active
  useEffect(() => {
    loadOrder(false);
  }, [loadOrder]);

  useEffect(() => {
    if (!order || TERMINAL_STATUSES.includes(order.status)) return;
    const timer = setInterval(() => {
      loadOrder(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [order, loadOrder]);

  const handleGenerateQris = async () => {
    setActionLoading(true);
    setError(null);
    try {
      const res = await initiateQrisPayment(token, orderId);
      setQris(res);
      try {
        sessionStorage.setItem(`qris:${orderId}`, JSON.stringify(res));
      } catch {
        // ignore storage errors
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal membuat kode QRIS.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    setActionLoading(true);
    setError(null);
    try {
      const updated = await cancelQrOrder(token, orderId);
      setOrder(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal membatalkan pesanan.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-espresso-700">
        <Loader2 className="w-7 h-7 animate-spin" />
        <p className="text-sm font-medium">Memuat status pesanan...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-white rounded-3xl border border-espresso-100 p-7 text-center shadow-sm">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="font-bold text-base text-espresso-900">
            Pesanan Tidak Ditemukan
          </h1>
          <p className="text-xs text-espresso-600 mt-1.5">
            {error || 'Data pesanan tidak tersedia.'}
          </p>
          <Link
            href={`/m/${encodeURIComponent(token)}`}
            className="inline-block mt-5 px-4 py-2 rounded-xl bg-espresso-900 text-white text-xs font-semibold"
          >
            Kembali ke Menu
          </Link>
        </div>
      </div>
    );
  }

  const currentRank = STEP_RANK[order.status];
  const isUnpaid = order.status === 'menunggu_pembayaran';
  const isCancelledOrRefunded =
    order.status === 'dibatalkan' ||
    order.status === 'kedaluwarsa' ||
    order.status === 'refund';

  return (
    <div className="min-h-screen max-w-lg mx-auto pb-12 bg-[#faf6f2]">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-espresso-100 px-4 py-3.5 flex items-center justify-between">
        <Link
          href={`/m/${encodeURIComponent(token)}`}
          className="flex items-center gap-2 text-sm font-semibold text-espresso-900 hover:text-espresso-600"
        >
          <ArrowLeft className="w-4 h-4" />
          Order {shortOrderCode(order.id)}
        </Link>
        <div className="flex items-center gap-2">
          {order.tableNumber && (
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-espresso-900 text-xs font-bold">
              Meja {order.tableNumber}
            </span>
          )}
          <button
            type="button"
            onClick={() => loadOrder(false)}
            disabled={refreshing}
            className="p-2 rounded-xl border border-espresso-200 text-espresso-700 hover:bg-espresso-50"
            aria-label="Refresh status"
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
            />
          </button>
        </div>
      </header>

      <main className="px-4 pt-5 space-y-4">
        {error && (
          <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Payment Instruction Card when Unpaid */}
        {isUnpaid && (
          <section className="bg-white rounded-3xl border border-espresso-100 p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                {qris || initialMode === 'qris' ? (
                  <CreditCard className="w-5 h-5" />
                ) : (
                  <Store className="w-5 h-5" />
                )}
              </div>
              <div>
                <h2 className="font-bold text-sm text-espresso-900">
                  Menunggu Pembayaran
                </h2>
                <p className="text-xs text-espresso-500">
                  Pesanan otomatis masuk antrian barista setelah dibayar.
                </p>
              </div>
            </div>

            {qris && qrDataUrl ? (
              <div className="p-4 rounded-2xl bg-espresso-50 border border-espresso-100 text-center space-y-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrDataUrl}
                  alt="QRIS Payment Code"
                  className="w-48 h-48 mx-auto rounded-xl bg-white p-2 shadow-sm"
                />
                <div>
                  <p className="text-xs text-espresso-600">
                    Scan QRIS dengan e-wallet / mobile banking
                  </p>
                  <p className="text-base font-bold text-espresso-900 mt-0.5">
                    {formatRupiah(qris.amount)}
                  </p>
                  <p className="text-[11px] text-espresso-500 mt-1">
                    Ref: <span className="font-mono">{qris.gatewayRef}</span>
                    {qris.mode === 'simulation'
                      ? ' · Mode Simulasi'
                      : qris.isSandbox
                        ? ' · Midtrans Sandbox'
                        : ' · Midtrans QRIS'}
                  </p>
                  {qris.mode === 'midtrans' &&
                    qris.isSandbox &&
                    qris.qrCodeUrl && (
                      <div className="mt-3 pt-3 border-t border-espresso-200/70 space-y-2">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!qris.qrCodeUrl) return;
                            await navigator.clipboard.writeText(qris.qrCodeUrl);
                            setCopiedUrl(true);
                            setTimeout(() => setCopiedUrl(false), 2000);
                          }}
                          className="w-full py-2 px-3 rounded-xl bg-amber-100 text-espresso-900 text-xs font-semibold hover:bg-amber-200 transition"
                        >
                          {copiedUrl
                            ? '✓ QR Code URL Disalin!'
                            : 'Salin QR Code URL (untuk Simulator Midtrans)'}
                        </button>
                        <a
                          href="https://simulator.sandbox.midtrans.com/v2/qris/index"
                          target="_blank"
                          rel="noreferrer"
                          className="block text-[11px] font-semibold text-espresso-700 underline"
                        >
                          Buka Midtrans QRIS Simulator ↗
                        </a>
                      </div>
                    )}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/70 space-y-3">
                <p className="text-xs text-espresso-800 leading-relaxed">
                  Silakan sebutkan{' '}
                  <strong>Order {shortOrderCode(order.id)}</strong>
                  {order.tableNumber ? (
                    <>
                      {' '}
                      (<strong>Meja {order.tableNumber}</strong>)
                    </>
                  ) : null}{' '}
                  ke kasir untuk membayar sebesar{' '}
                  <strong>{formatRupiah(order.total)}</strong>.
                </p>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleGenerateQris}
                  className="w-full py-2.5 rounded-xl bg-espresso-900 text-white text-xs font-semibold hover:bg-espresso-800 disabled:opacity-60 transition"
                >
                  {actionLoading
                    ? 'Membuat QRIS...'
                    : 'Atau Bayar Sekarang via QRIS'}
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={actionLoading}
              onClick={handleCancel}
              className="w-full py-2.5 rounded-xl border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 disabled:opacity-60 transition"
            >
              Batalkan Pesanan
            </button>
          </section>
        )}

        {/* Cancelled / Expired / Refunded State */}
        {isCancelledOrRefunded && (
          <section className="bg-red-50 rounded-3xl border border-red-200 p-5 flex items-center gap-3">
            <XCircle className="w-8 h-8 text-red-500 shrink-0" />
            <div>
              <h2 className="font-bold text-sm text-red-900 capitalize">
                Pesanan {order.status}
              </h2>
              <p className="text-xs text-red-700 mt-0.5">
                Silakan buat pesanan baru jika Anda masih ingin memesan.
              </p>
            </div>
          </section>
        )}

        {/* Progress Stepper */}
        {!isCancelledOrRefunded && (
          <section className="bg-white rounded-3xl border border-espresso-100 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-sm text-espresso-900">
                Status Pesanan
              </h2>
              {!TERMINAL_STATUSES.includes(order.status) && (
                <span className="text-[11px] text-espresso-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Auto-refresh 5 dtk
                </span>
              )}
            </div>

            <div className="space-y-4">
              {PROGRESS_STEPS.map((step, index) => {
                const isDone = currentRank > index || order.status === 'selesai';
                const isCurrent =
                  currentRank === index && order.status !== 'selesai';

                return (
                  <div key={step.key} className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : isCurrent ? (
                        <Coffee className="w-5 h-5 text-amber-600 animate-pulse" />
                      ) : (
                        <div className="w-5 h-5 rounded-full border-2 border-espresso-200" />
                      )}
                    </div>
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          isDone || isCurrent
                            ? 'text-espresso-900'
                            : 'text-espresso-500/70'
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="text-xs text-espresso-500">{step.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Order Items Summary */}
        <section className="bg-white rounded-3xl border border-espresso-100 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-espresso-900">
              Rincian Pesanan
            </h2>
            {order.customerName && (
              <span className="text-xs text-espresso-500">
                Atas nama: <strong>{order.customerName}</strong>
              </span>
            )}
          </div>

          <div className="divide-y divide-espresso-100">
            {(order.items ?? []).map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex items-start justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-medium text-espresso-900">
                    {item.menuName || 'Menu'} × {item.qty}
                  </p>
                  {item.note && (
                    <p className="text-xs text-espresso-500">
                      Catatan: {item.note}
                    </p>
                  )}
                </div>
                <span className="font-semibold text-espresso-900 whitespace-nowrap">
                  {formatRupiah(item.price * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-espresso-100 flex justify-between font-bold text-base text-espresso-900">
            <span>Total</span>
            <span>{formatRupiah(order.total)}</span>
          </div>
        </section>

        <Link
          href={`/m/${encodeURIComponent(token)}`}
          className="block w-full text-center py-3 rounded-2xl bg-espresso-100 text-espresso-900 text-sm font-semibold hover:bg-espresso-200 transition"
        >
          Pesan Menu Lagi
        </Link>
      </main>
    </div>
  );
}
