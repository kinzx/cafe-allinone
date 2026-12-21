import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Loader2, Printer, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { formatRupiah } from '../lib/format';
import { DailyReport } from '../lib/types';

export function ReportsView() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [report, setReport] = useState<DailyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getDailyReport(date);
      setReport(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat laporan');
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportCsv = () => {
    if (!report) return;
    const rows = [
      ['Tanggal', report.date],
      ['Transaksi', String(report.transactions)],
      ['Omzet Kotor', String(report.grossRevenue)],
      ['Pengeluaran', String(report.totalExpenses)],
      ['Omzet Bersih', String(report.netRevenue)],
      ['Selisih Kas', String(report.cashDiffTotal)],
      [],
      ['Metode Pembayaran', 'Jumlah Transaksi', 'Total'],
      ...report.paymentsByMethod.map((p) => [
        p.method.toUpperCase(),
        String(p.count),
        String(p.total),
      ]),
      [],
      ['Top Menu', 'Qty Terjual', 'Omzet'],
      ...report.topMenus.map((m) => [
        m.name,
        String(m.qtySold),
        String(m.revenue),
      ]),
    ];

    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-cafe-${report.date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    if (!report) return;
    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:x="urn:schemas-microsoft-com:office:excel"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8" /></head>
      <body>
        <h2>Laporan Harian Cafe All-in-One (${report.date})</h2>
        <table border="1" cellpadding="6">
          <tr><th>Metrik</th><th>Nilai</th></tr>
          <tr><td>Transaksi Lunas</td><td>${report.transactions}</td></tr>
          <tr><td>Omzet Kotor</td><td>${report.grossRevenue}</td></tr>
          <tr><td>Pengeluaran</td><td>${report.totalExpenses}</td></tr>
          <tr><td>Omzet Bersih</td><td>${report.netRevenue}</td></tr>
          <tr><td>Selisih Kas</td><td>${report.cashDiffTotal}</td></tr>
        </table>
        <br />
        <h3>Pembayaran per Metode</h3>
        <table border="1" cellpadding="6">
          <tr><th>Metode</th><th>Jumlah</th><th>Total</th></tr>
          ${report.paymentsByMethod
            .map(
              (p) =>
                `<tr><td>${p.method.toUpperCase()}</td><td>${p.count}</td><td>${p.total}</td></tr>`,
            )
            .join('')}
        </table>
        <br />
        <h3>Top 5 Menu Terlaris</h3>
        <table border="1" cellpadding="6">
          <tr><th>Menu</th><th>Qty</th><th>Omzet</th></tr>
          ${report.topMenus
            .map(
              (m) =>
                `<tr><td>${m.name}</td><td>${m.qtySold}</td><td>${m.revenue}</td></tr>`,
            )
            .join('')}
        </table>
      </body>
      </html>
    `;
    const blob = new Blob([html], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-cafe-${report.date}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-950">
            Laporan Omzet Harian
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Ringkasan omzet, metode pembayaran, pengeluaran, dan top 5 menu.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl liquid-pill px-3 py-2 text-xs font-semibold text-zinc-950"
          />
          <button
            type="button"
            onClick={loadReport}
            className="p-2 rounded-xl liquid-pill text-zinc-900 hover:bg-white"
            aria-label="Refresh laporan"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!report}
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl liquid-pill text-zinc-950 text-xs font-semibold hover:bg-white flex items-center gap-1.5 disabled:opacity-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Excel
          </button>
          <button
            type="button"
            disabled={!report}
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl liquid-pill text-zinc-950 text-xs font-semibold hover:bg-white flex items-center gap-1.5 disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            PDF
          </button>
          <button
            type="button"
            disabled={!report}
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-zinc-600 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memuat
          laporan...
        </div>
      ) : (
        report && (
          <div id="report-print-area" className="space-y-6">
            {/* KPI Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="liquid-glass-dark text-white rounded-3xl p-5">
                <p className="text-xs text-zinc-400">Omzet Kotor</p>
                <p className="text-2xl font-bold mt-1">
                  {formatRupiah(report.grossRevenue)}
                </p>
                <p className="text-[11px] text-zinc-400 mt-1">
                  {report.transactions} transaksi lunas
                </p>
              </div>
              <div className="liquid-glass rounded-3xl p-5">
                <p className="text-xs text-zinc-500">Pengeluaran</p>
                <p className="text-2xl font-bold text-zinc-950 mt-1">
                  {formatRupiah(report.totalExpenses)}
                </p>
              </div>
              <div className="liquid-glass rounded-3xl p-5">
                <p className="text-xs text-zinc-500">Omzet Bersih</p>
                <p className="text-2xl font-bold text-zinc-950 mt-1">
                  {formatRupiah(report.netRevenue)}
                </p>
              </div>
              <div className="liquid-glass rounded-3xl p-5">
                <p className="text-xs text-zinc-500">Selisih Kas Shift</p>
                <p className="text-2xl font-bold text-zinc-950 mt-1">
                  {formatRupiah(report.cashDiffTotal)}
                </p>
                <p className="text-[11px] text-zinc-500 mt-1">
                  {report.closedSessions} shift ditutup
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Breakdown per Metode Bayar */}
              <section className="liquid-glass rounded-3xl p-5 space-y-3">
                <h3 className="font-bold text-sm text-zinc-950">
                  Pembayaran per Metode
                </h3>
                {report.paymentsByMethod.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4 text-center">
                    Belum ada transaksi pada tanggal ini.
                  </p>
                ) : (
                  <div className="divide-y divide-black/10 text-sm">
                    {report.paymentsByMethod.map((item) => (
                      <div
                        key={item.method}
                        className="py-2.5 flex items-center justify-between"
                      >
                        <div>
                          <span className="font-semibold uppercase text-zinc-950">
                            {item.method}
                          </span>
                          <span className="text-xs text-zinc-500 ml-2">
                            ({item.count} trx)
                          </span>
                        </div>
                        <span className="font-bold text-zinc-950">
                          {formatRupiah(item.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Top 5 Menu */}
              <section className="liquid-glass rounded-3xl p-5 space-y-3">
                <h3 className="font-bold text-sm text-zinc-950">
                  Top 5 Menu Terlaris
                </h3>
                {report.topMenus.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4 text-center">
                    Belum ada penjualan menu pada tanggal ini.
                  </p>
                ) : (
                  <div className="divide-y divide-black/10 text-sm">
                    {report.topMenus.map((m, idx) => (
                      <div
                        key={m.menuId}
                        className="py-2.5 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-6 h-6 rounded-full bg-zinc-950 text-white text-xs font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="font-semibold text-zinc-950">
                              {m.name}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {m.qtySold} porsi
                            </p>
                          </div>
                        </div>
                        <span className="font-bold text-zinc-950">
                          {formatRupiah(m.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )
      )}
    </div>
  );
}
