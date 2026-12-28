import { useCallback, useEffect, useState } from 'react';
import { Loader2, MessageSquareText, RefreshCw, Star } from 'lucide-react';
import { api } from '../lib/api';
import { shortOrderCode } from '../lib/format';
import { FeedbackSummary } from '../lib/types';

export function FeedbackView() {
  const [data, setData] = useState<FeedbackSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getFeedback(100);
      setData(res);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat kritik & saran',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  if (loading && !data) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-zinc-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memuat
        kritik &amp; saran...
      </div>
    );
  }

  const total = data?.total ?? 0;
  const avg = data?.averageRating ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-950">
            Kritik &amp; Saran Customer
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Masukan otomatis muncul di halaman customer setelah pesanan selesai.
          </p>
        </div>

        <button
          type="button"
          onClick={loadFeedback}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl liquid-pill text-xs font-semibold text-zinc-950 hover:bg-white"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-4 liquid-glass-dark text-white rounded-3xl p-5 flex flex-col justify-between">
          <p className="text-xs text-zinc-400 font-medium">Rata-rata Rating</p>
          <div className="flex items-end gap-2 mt-2">
            <span className="text-4xl font-bold tabular-nums">
              {total > 0 ? avg.toFixed(1) : '-'}
            </span>
            <span className="text-sm text-zinc-400 pb-1">/ 5.0</span>
          </div>
          <div className="flex items-center gap-1 mt-3">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-4 h-4 ${
                  star <= Math.round(avg)
                    ? 'fill-white text-white'
                    : 'text-zinc-600'
                }`}
              />
            ))}
            <span className="text-[11px] text-zinc-400 ml-1.5">
              {total} ulasan
            </span>
          </div>
        </div>

        <div className="md:col-span-8 liquid-glass rounded-3xl p-5 space-y-2.5">
          <p className="text-xs font-bold text-zinc-950">Distribusi Bintang</p>
          {[5, 4, 3, 2, 1].map((star) => {
            const count = data?.breakdown?.[star] ?? 0;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div key={star} className="flex items-center gap-3 text-xs">
                <span className="w-10 inline-flex items-center gap-1 font-semibold text-zinc-800">
                  {star} <Star className="w-3 h-3 fill-zinc-900 text-zinc-900" />
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-black/[0.06] overflow-hidden">
                  <span
                    className="block h-full rounded-full bg-zinc-950 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-12 text-right text-zinc-500 tabular-nums">
                  {count} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feedback List */}
      <div className="space-y-3">
        {(data?.items ?? []).length === 0 ? (
          <div className="liquid-glass rounded-3xl p-10 text-center space-y-2">
            <MessageSquareText className="w-8 h-8 text-zinc-400 mx-auto" />
            <p className="text-sm font-semibold text-zinc-950">
              Belum ada kritik &amp; saran
            </p>
            <p className="text-xs text-zinc-500">
              Ulasan akan muncul setelah customer menyelesaikan pesanan QR dan
              mengirim masukan.
            </p>
          </div>
        ) : (
          (data?.items ?? []).map((item) => (
            <div
              key={item.id}
              className="liquid-glass rounded-3xl p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-xs text-zinc-950">
                    {item.customerName || 'Guest'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full liquid-pill text-[11px] font-semibold text-zinc-900">
                    {shortOrderCode(item.orderId)}
                  </span>
                  {item.tableNumber && (
                    <span className="text-[11px] text-zinc-500">
                      Meja {item.tableNumber}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3.5 h-3.5 ${
                          star <= item.rating
                            ? 'fill-zinc-950 text-zinc-950'
                            : 'text-zinc-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-zinc-500">
                    {new Date(item.createdAt).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
              {item.comment ? (
                <p className="text-xs text-zinc-800 leading-relaxed">
                  {item.comment}
                </p>
              ) : (
                <p className="text-xs text-zinc-400 italic">
                  Tidak ada komentar tambahan.
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
