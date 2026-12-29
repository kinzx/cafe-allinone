'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
  MessageSquareText,
  RefreshCw,
  Star,
  Store,
  XCircle,
} from 'lucide-react';
import {
  cancelQrOrder,
  fetchOrderFeedback,
  fetchOrderStatus,
  initiateQrisPayment,
  submitOrderFeedback,
} from '@/lib/api';
import { formatRupiah, shortOrderCode } from '@/lib/format';
import {
  OrderFeedback,
  OrderResponse,
  OrderStatus,
  QrisPaymentResponse,
} from '@/lib/types';

const RATING_LABELS: Record<number, string> = {
  1: 'Sangat Kurang',
  2: 'Kurang',
  3: 'Cukup',
  4: 'Puas',
  5: 'Sangat Puas',
};

const POSITIVE_FEEDBACK_TAGS = [
  'Layanan cepat',
  'Barista ramah',
  'Rasa enak',
  'Tempat nyaman',
  'Harga pas',
  'Penyajian rapi',
];

const CRITICAL_FEEDBACK_TAGS = [
  'Layanan agak lama',
  'Rasa kurang pas',
  'Kurang ramah',
  'Tempat kurang bersih',
  'Suhu kurang sesuai',
];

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

  // Feedback (Kritik & Saran) state — shown when order.status === 'selesai'
  const [feedback, setFeedback] = useState<OrderFeedback | null>(null);
  const [feedbackChecked, setFeedbackChecked] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const commentRef = useRef<HTMLTextAreaElement>(null);

  const feedbackTags =
    rating >= 4 ? POSITIVE_FEEDBACK_TAGS : CRITICAL_FEEDBACK_TAGS;

  const toggleFeedbackTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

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

  useEffect(() => {
    if (!order || order.status !== 'selesai' || feedbackChecked) return;
    let active = true;
    fetchOrderFeedback(token, orderId)
      .then((res) => {
        if (active) setFeedback(res);
      })
      .catch(() => {
        // ignore fetch errors for optional feedback check
      })
      .finally(() => {
        if (active) setFeedbackChecked(true);
      });
    return () => {
      active = false;
    };
  }, [order, token, orderId, feedbackChecked]);

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingFeedback(true);
    setFeedbackError(null);
    const trimmed = comment.trim();
    const combinedComment =
      selectedTags.length > 0 && trimmed
        ? `${selectedTags.join(', ')} — ${trimmed}`
        : selectedTags.length > 0
          ? selectedTags.join(', ')
          : trimmed;
    try {
      const saved = await submitOrderFeedback(token, orderId, {
        rating,
        ...(combinedComment ? { comment: combinedComment } : {}),
      });
      setFeedback(saved);
    } catch (err) {
      setFeedbackError(
        err instanceof Error
          ? err.message
          : 'Gagal mengirim kritik & saran. Coba lagi.',
      );
    } finally {
      setSendingFeedback(false);
    }
  };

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
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-zinc-700 anim-fade-in">
        <Loader2 className="w-7 h-7 animate-spin text-zinc-950" />
        <p className="text-sm font-medium">Memuat status pesanan...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 anim-fade-in">
        <div className="w-full max-w-sm liquid-glass rounded-[2rem] p-7 text-center anim-modal-in">
          <AlertCircle className="w-10 h-10 text-zinc-900 mx-auto mb-3" />
          <h1 className="font-bold text-base text-zinc-950">
            Pesanan Tidak Ditemukan
          </h1>
          <p className="text-xs text-zinc-600 mt-1.5">
            {error || 'Data pesanan tidak tersedia.'}
          </p>
          <Link
            href={`/m/${encodeURIComponent(token)}`}
            className="inline-block mt-5 px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold active:scale-[0.98] transition-all duration-150"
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
    <div className="min-h-screen max-w-lg mx-auto pb-12">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/70 backdrop-blur-2xl border-b border-black/[0.06] px-4 py-3.5 flex items-center justify-between">
        <Link
          href={`/m/${encodeURIComponent(token)}`}
          className="flex items-center gap-2 text-sm font-semibold text-zinc-950 hover:text-zinc-600"
        >
          <ArrowLeft className="w-4 h-4" />
          Order {shortOrderCode(order.id)}
        </Link>
        <div className="flex items-center gap-2">
          {order.tableNumber && (
            <span className="px-2.5 py-1 rounded-full liquid-pill text-zinc-950 text-xs font-bold">
              Meja {order.tableNumber}
            </span>
          )}
          <button
            type="button"
            onClick={() => loadOrder(false)}
            disabled={refreshing}
            className="p-2 rounded-xl liquid-pill text-zinc-900 hover:bg-white"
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
          <div className="p-3 rounded-2xl bg-zinc-950 text-white text-xs anim-expand">
            {error}
          </div>
        )}

        {/* Payment Instruction Card when Unpaid */}
        {isUnpaid && (
          <section className="liquid-glass rounded-3xl p-5 space-y-4 anim-fade-up">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl liquid-glass-dark text-white flex items-center justify-center">
                {qris || initialMode === 'qris' ? (
                  <CreditCard className="w-5 h-5" />
                ) : (
                  <Store className="w-5 h-5" />
                )}
              </div>
              <div>
                <h2 className="font-bold text-sm text-zinc-950">
                  Menunggu Pembayaran
                </h2>
                <p className="text-xs text-zinc-500">
                  Pesanan otomatis masuk antrian barista setelah dibayar.
                </p>
              </div>
            </div>

            {qris && qrDataUrl ? (
              <div className="p-4 rounded-2xl bg-white/80 border border-black/[0.08] text-center space-y-3 anim-modal-in">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrDataUrl}
                  alt="QRIS Payment Code"
                  className="w-48 h-48 mx-auto rounded-2xl bg-white p-2 border border-black/10 shadow-sm"
                />
                <div>
                  <p className="text-xs text-zinc-600">
                    Scan QRIS dengan e-wallet / mobile banking
                  </p>
                  <p className="text-base font-bold text-zinc-950 mt-0.5">
                    {formatRupiah(qris.amount)}
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-1">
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
                      <div className="mt-3 pt-3 border-t border-black/10 space-y-2">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!qris.qrCodeUrl) return;
                            await navigator.clipboard.writeText(qris.qrCodeUrl);
                            setCopiedUrl(true);
                            setTimeout(() => setCopiedUrl(false), 2000);
                          }}
                          className="w-full py-2 px-3 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 transition"
                        >
                          {copiedUrl
                            ? '✓ QR Code URL Disalin!'
                            : 'Salin QR Code URL (untuk Simulator Midtrans)'}
                        </button>
                        <a
                          href="https://simulator.sandbox.midtrans.com/v2/qris/index"
                          target="_blank"
                          rel="noreferrer"
                          className="block text-[11px] font-semibold text-zinc-700 underline"
                        >
                          Buka Midtrans QRIS Simulator ↗
                        </a>
                      </div>
                    )}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-black/[0.03] border border-black/[0.08] space-y-3">
                <p className="text-xs text-zinc-800 leading-relaxed">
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
                  className="w-full py-2.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60 transition"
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
              className="w-full py-2.5 rounded-xl border border-black/15 text-zinc-700 text-xs font-semibold hover:bg-black/5 disabled:opacity-60 transition"
            >
              Batalkan Pesanan
            </button>
          </section>
        )}

        {/* Cancelled / Expired / Refunded State */}
        {isCancelledOrRefunded && (
          <section className="liquid-glass rounded-3xl p-5 flex items-center gap-3 anim-fade-up">
            <XCircle className="w-8 h-8 text-zinc-900 shrink-0" />
            <div>
              <h2 className="font-bold text-sm text-zinc-950 capitalize">
                Pesanan {order.status}
              </h2>
              <p className="text-xs text-zinc-600 mt-0.5">
                Silakan buat pesanan baru jika Anda masih ingin memesan.
              </p>
            </div>
          </section>
        )}

        {/* Progress Stepper */}
        {!isCancelledOrRefunded && (
          <section className="liquid-glass rounded-3xl p-5 anim-fade-up">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-sm text-zinc-950">
                Status Pesanan
              </h2>
              {!TERMINAL_STATUSES.includes(order.status) && (
                <span className="text-[11px] text-zinc-500 flex items-center gap-1">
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
                        <CheckCircle2 className="w-5 h-5 text-zinc-950" />
                      ) : isCurrent ? (
                        <Coffee className="w-5 h-5 text-zinc-950 animate-pulse" />
                      ) : (
                        <div className="w-5 h-5 rounded-full border-2 border-zinc-300" />
                      )}
                    </div>
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          isDone || isCurrent
                            ? 'text-zinc-950'
                            : 'text-zinc-400'
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="text-xs text-zinc-500">{step.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Order Items Summary */}
        <section className="liquid-glass rounded-3xl p-5 space-y-3 anim-fade-up">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-zinc-950">
              Rincian Pesanan
            </h2>
            {order.customerName && (
              <span className="text-xs text-zinc-500">
                Atas nama: <strong className="text-zinc-900">{order.customerName}</strong>
              </span>
            )}
          </div>

          <div className="divide-y divide-black/10">
            {(order.items ?? []).map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex items-start justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-medium text-zinc-950">
                    {item.menuName || 'Menu'} × {item.qty}
                  </p>
                  {item.note && (
                    <p className="text-xs text-zinc-500">
                      Catatan: {item.note}
                    </p>
                  )}
                </div>
                <span className="font-semibold text-zinc-950 whitespace-nowrap">
                  {formatRupiah(item.price * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-black/10 flex justify-between font-bold text-base text-zinc-950">
            <span>Total</span>
            <span>{formatRupiah(order.total)}</span>
          </div>
        </section>

        {/* Feedback Card (Kritik & Saran) — Appears once order is Selesai */}
        {order.status === 'selesai' && (
          <section className="liquid-glass rounded-3xl p-5 space-y-4 anim-fade-up">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl liquid-glass-dark text-white flex items-center justify-center shrink-0">
                <MessageSquareText className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-bold text-sm text-zinc-950">
                  Kritik &amp; Saran
                </h2>
                <p className="text-xs text-zinc-500">
                  Pesanan Anda sudah selesai. Bagaimana pengalaman Anda?
                </p>
              </div>
            </div>

            {feedback ? (
              <div className="p-4 rounded-2xl bg-black/[0.04] border border-black/10 space-y-2 anim-fade-in">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= feedback.rating
                            ? 'fill-zinc-950 text-zinc-950'
                            : 'text-zinc-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-bold text-zinc-700">
                    {RATING_LABELS[feedback.rating] ?? `${feedback.rating}/5`}
                  </span>
                </div>
                {feedback.comment && (
                  <p className="text-xs text-zinc-800 leading-relaxed">
                    &ldquo;{feedback.comment}&rdquo;
                  </p>
                )}
                <p className="text-[11px] text-zinc-500 pt-1">
                  Terima kasih atas masukan Anda!
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-center gap-2 py-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => {
                          const wasPositive = rating >= 4;
                          const nextPositive = star >= 4;
                          setRating(star);
                          if (wasPositive !== nextPositive) {
                            setSelectedTags([]);
                          }
                        }}
                        aria-label={`Beri rating ${star} dari 5`}
                        className="p-1.5 rounded-xl hover:bg-black/[0.06] transition active:scale-90"
                      >
                        <Star
                          className={`w-7 h-7 transition ${
                            star <= rating
                              ? 'fill-zinc-950 text-zinc-950'
                              : 'text-zinc-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <p className="text-center text-xs font-semibold text-zinc-700">
                    {RATING_LABELS[rating]}
                  </p>
                </div>

                {/* Quick Template Chips */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-zinc-500 text-center">
                    Pilih cepat (opsional):
                  </p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {feedbackTags.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleFeedbackTag(tag)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition active:scale-95 ${
                            active
                              ? 'bg-zinc-950 text-white'
                              : 'liquid-pill text-zinc-700 hover:bg-white'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => commentRef.current?.focus()}
                      className="px-3 py-1.5 rounded-full text-[11px] font-semibold liquid-pill text-zinc-700 hover:bg-white transition active:scale-95"
                    >
                      Lainnya...
                    </button>
                  </div>
                </div>

                <textarea
                  ref={commentRef}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder="Tulis kritik atau saran Anda (rasa, pelayanan, kecepatan)..."
                  className="w-full rounded-2xl bg-white/80 border border-black/10 px-3.5 py-2.5 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
                />

                {feedbackError && (
                  <div className="p-2.5 rounded-xl bg-zinc-950 text-white text-[11px]">
                    {feedbackError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={sendingFeedback}
                  className="w-full py-2.5 rounded-2xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60 transition"
                >
                  {sendingFeedback ? 'Mengirim...' : 'Kirim Kritik & Saran'}
                </button>
              </form>
            )}
          </section>
        )}

        <Link
          href={`/m/${encodeURIComponent(token)}`}
          className="block w-full text-center py-3 rounded-2xl liquid-pill text-zinc-950 text-sm font-semibold hover:bg-white active:scale-[0.98] transition-all duration-150"
        >
          Pesan Menu Lagi
        </Link>
      </main>
    </div>
  );
}
