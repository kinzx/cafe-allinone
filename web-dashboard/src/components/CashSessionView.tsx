import { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, Wallet } from 'lucide-react';
import { api } from '../lib/api';
import { formatRupiah, formatTime } from '../lib/format';
import { CashSession, Expense } from '../lib/types';

export function CashSessionView() {
  const [session, setSession] = useState<CashSession | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [openingCash, setOpeningCash] = useState('500000');
  const [closingCash, setClosingCash] = useState('');
  const [lastClosed, setLastClosed] = useState<CashSession | null>(null);
  const [busy, setBusy] = useState(false);

  const [expCategory, setExpCategory] = useState('Bahan Baku');
  const [expAmount, setExpAmount] = useState('');
  const [expNote, setExpNote] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [curSession, expList] = await Promise.all([
        api.getCurrentCashSession(),
        api.getExpenses(),
      ]);
      setSession(curSession);
      setExpenses(expList);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data kasir');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(openingCash);
    if (Number.isNaN(amount) || amount < 0) return;
    setBusy(true);
    setError(null);
    try {
      const created = await api.openCashSession(amount);
      setSession(created);
      setLastClosed(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal buka shift kasir');
    } finally {
      setBusy(false);
    }
  };

  const handleCloseSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    const amount = Number(closingCash);
    if (Number.isNaN(amount) || amount < 0) return;
    setBusy(true);
    setError(null);
    try {
      const closed = await api.closeCashSession(session.id, amount);
      setLastClosed(closed);
      setSession(null);
      setClosingCash('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal tutup shift kasir');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(expAmount);
    if (!expCategory.trim() || Number.isNaN(amount) || amount <= 0) return;
    setBusy(true);
    setError(null);
    try {
      await api.createExpense({
        category: expCategory.trim(),
        amount,
        note: expNote.trim() || undefined,
      });
      setExpAmount('');
      setExpNote('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencatat pengeluaran');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-zinc-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memuat sesi
        kasir...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-zinc-950">
          Sesi Kasir &amp; Pengeluaran
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          Buka shift dengan kas awal, catat pengeluaran tunai, dan hitung
          selisih kas saat tutup shift.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Buka / Tutup Shift */}
        <section className="liquid-glass rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-zinc-900" />
            <h3 className="font-bold text-base text-zinc-950">
              Buka / Tutup Shift Kasir
            </h3>
          </div>

          {!session ? (
            <form onSubmit={handleOpenSession} className="space-y-3">
              <p className="text-xs text-zinc-500">
                Belum ada sesi kasir aktif untuk akun Anda.
              </p>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Kas Awal di Laci (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={openingCash}
                  onChange={(e) => setOpeningCash(e.target.value)}
                  className="w-full rounded-xl bg-white/80 border border-black/10 px-3.5 py-2.5 text-sm text-zinc-950"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
              >
                Buka Shift Kasir
              </button>
            </form>
          ) : (
            <form onSubmit={handleCloseSession} className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-black/[0.04] border border-black/[0.08] text-xs space-y-1">
                <p className="font-bold text-zinc-950">Shift Sedang Aktif</p>
                <p className="text-zinc-600">
                  Dibuka pukul {formatTime(session.openedAt)} · Kas Awal:{' '}
                  <strong className="text-zinc-950">
                    {formatRupiah(session.openingCash)}
                  </strong>
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Uang Fisik Kas Akhir (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={closingCash}
                  onChange={(e) => setClosingCash(e.target.value)}
                  placeholder="Masukkan jumlah uang fisik di laci"
                  className="w-full rounded-xl bg-white/80 border border-black/10 px-3.5 py-2.5 text-sm text-zinc-950"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
              >
                Tutup Shift &amp; Hitung Selisih Kas
              </button>
            </form>
          )}

          {lastClosed && (
            <div className="p-4 rounded-2xl liquid-glass-dark text-white text-xs space-y-1.5">
              <p className="font-bold text-sm">Rekap Tutup Shift Terakhir</p>
              <div className="flex justify-between text-zinc-300">
                <span>Kas Diharapkan (Expected)</span>
                <strong>
                  {formatRupiah(lastClosed.expected ?? lastClosed.expectedCash)}
                </strong>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>Kas Fisik (Actual)</span>
                <strong>
                  {formatRupiah(lastClosed.actual ?? lastClosed.closingCash)}
                </strong>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-white/15 text-sm font-bold">
                <span>Selisih Kas</span>
                <span>{formatRupiah(lastClosed.diff)}</span>
              </div>
            </div>
          )}
        </section>

        {/* Catat Pengeluaran */}
        <section className="liquid-glass rounded-3xl p-5 space-y-4">
          <h3 className="font-bold text-base text-zinc-950 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Catat Pengeluaran Operasional
          </h3>

          <form onSubmit={handleCreateExpense} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value)}
                placeholder="Kategori (mis: Es Batu, Susu)"
                className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
              />
              <input
                type="number"
                required
                min={1}
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="Nominal (Rp)"
                className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
              />
            </div>
            <input
              type="text"
              value={expNote}
              onChange={(e) => setExpNote(e.target.value)}
              placeholder="Catatan (opsional)"
              className="w-full rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
            >
              Simpan Pengeluaran
            </button>
          </form>

          <div className="divide-y divide-black/10 max-h-60 overflow-y-auto pt-2">
            {expenses.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4 text-center">
                Belum ada catatan pengeluaran.
              </p>
            ) : (
              expenses.map((exp) => (
                <div
                  key={exp.id}
                  className="py-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold text-zinc-950">
                      {exp.category || 'Lainnya'}
                    </p>
                    <p className="text-zinc-500">
                      {exp.note || '-'} · {formatTime(exp.createdAt)}
                    </p>
                  </div>
                  <span className="font-bold text-zinc-950">
                    -{formatRupiah(exp.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
