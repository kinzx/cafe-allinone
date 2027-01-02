import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { AuditLogEntry } from '../lib/types';

export function AuditLogsView() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAuditLogs(100);
      setLogs(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat audit log');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-950 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5" />
            Audit Log
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Riwayat otomatis perubahan penting dan order kedaluwarsa.
          </p>
        </div>
        <button
          type="button"
          onClick={loadLogs}
          className="px-3.5 py-2 rounded-xl liquid-pill text-xs font-semibold text-zinc-900 hover:bg-white flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-zinc-600 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memuat
          audit log...
        </div>
      ) : (
        <div className="liquid-glass rounded-3xl overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="bg-black/[0.04] text-zinc-600 uppercase">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Aksi</th>
                <th className="px-4 py-3">Entitas</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10">
              {logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-zinc-500"
                  >
                    Belum ada catatan audit log.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/40">
                    <td className="px-4 py-3 whitespace-nowrap text-zinc-600">
                      {new Date(log.createdAt).toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-zinc-950">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {log.entity || '-'}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {log.userName || 'System'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-zinc-500 max-w-xs truncate">
                      {log.after ? JSON.stringify(log.after) : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
