import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Download,
  ExternalLink,
  Loader2,
  QrCode,
  RefreshCw,
  X,
} from 'lucide-react';
import { api, getCustomerWebUrl } from '../lib/api';
import { CafeTable, TableStatus, UserRole } from '../lib/types';

interface TablesQrViewProps {
  role: UserRole;
}

const TABLE_STATUS_STYLE: Record<TableStatus, string> = {
  kosong: 'bg-emerald-100 text-emerald-800',
  terisi: 'bg-blue-100 text-blue-800',
  menunggu_konfirmasi: 'bg-amber-100 text-amber-800',
  menunggu_bayar: 'bg-orange-100 text-orange-800',
  selesai: 'bg-purple-100 text-purple-800',
};

export function TablesQrView({ role }: TablesQrViewProps) {
  const canManageStatus =
    role === 'owner' || role === 'manager' || role === 'kasir';
  const canRegenerate = role === 'owner' || role === 'manager';

  const [tables, setTables] = useState<CafeTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeQrTable, setActiveQrTable] = useState<CafeTable | null>(null);
  const [qrImageUrl, setQrImageUrl] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);

  const loadTables = useCallback(async () => {
    try {
      const data = await api.getTables();
      setTables(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat meja');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTables();
  }, [loadTables]);

  useEffect(() => {
    if (!activeQrTable?.qrToken) {
      setQrImageUrl(null);
      return;
    }
    const url = `${getCustomerWebUrl()}/m/${activeQrTable.qrToken}`;
    QRCode.toDataURL(url, { width: 280, margin: 2 })
      .then(setQrImageUrl)
      .catch(() => setQrImageUrl(null));
  }, [activeQrTable]);

  const handleStatusChange = async (tableId: string, status: TableStatus) => {
    try {
      await api.updateTableStatus(tableId, status);
      await loadTables();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal ubah status meja');
    }
  };

  const handleRegenerateQr = async (table: CafeTable) => {
    setRegenerating(true);
    try {
      const res = await api.regenerateTableQr(table.id);
      await loadTables();
      setActiveQrTable({ ...table, qrToken: res.token });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal regenerasi QR');
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-espresso-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin" /> Memuat 22 meja...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-espresso-900">
          Manajemen 22 Meja &amp; QR Code
        </h2>
        <p className="text-xs text-espresso-500 mt-0.5">
          Klik tombol QR pada tiap meja untuk melihat, mengunduh, atau membuka
          halaman order customer.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tables.map((table) => (
          <div
            key={table.id}
            className="bg-white rounded-2xl border border-espresso-100 p-4 shadow-sm space-y-3"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-base text-espresso-900">
                  Meja {table.number}
                </h3>
                <p className="text-xs text-espresso-500">
                  {table.area || 'Umum'} · {table.capacity} kursi
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${TABLE_STATUS_STYLE[table.status]}`}
              >
                {table.status.replace('_', ' ')}
              </span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              {canManageStatus && (
                <select
                  value={table.status}
                  onChange={(e) =>
                    handleStatusChange(table.id, e.target.value as TableStatus)
                  }
                  className="flex-1 rounded-xl border border-espresso-200 px-2.5 py-1.5 text-xs bg-white"
                >
                  <option value="kosong">Kosong</option>
                  <option value="terisi">Terisi</option>
                  <option value="menunggu_bayar">Menunggu Bayar</option>
                  <option value="selesai">Selesai</option>
                </select>
              )}

              <button
                type="button"
                onClick={() => setActiveQrTable(table)}
                className="px-3 py-1.5 rounded-xl bg-espresso-900 text-white text-xs font-semibold hover:bg-espresso-800 flex items-center gap-1"
              >
                <QrCode className="w-3.5 h-3.5" />
                QR
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* QR Modal */}
      {activeQrTable && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4 text-center relative">
            <button
              type="button"
              onClick={() => setActiveQrTable(null)}
              className="absolute right-4 top-4 p-1.5 rounded-xl text-espresso-500 hover:bg-espresso-50"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h3 className="font-bold text-lg text-espresso-900">
                QR Meja {activeQrTable.number}
              </h3>
              <p className="text-xs text-espresso-500">
                {activeQrTable.area || 'Indoor'} · Scan untuk pesan
              </p>
            </div>

            {qrImageUrl && (
              <img
                src={qrImageUrl}
                alt={`QR Meja ${activeQrTable.number}`}
                className="w-56 h-56 mx-auto rounded-2xl border border-espresso-100 p-2"
              />
            )}

            {activeQrTable.qrToken && (
              <p className="text-[11px] font-mono text-espresso-600 break-all bg-espresso-50 p-2 rounded-xl">
                {getCustomerWebUrl()}/m/{activeQrTable.qrToken}
              </p>
            )}

            <div className="flex flex-col gap-2">
              {qrImageUrl && (
                <a
                  href={qrImageUrl}
                  download={`qr-meja-${activeQrTable.number}.png`}
                  className="w-full py-2.5 rounded-xl bg-espresso-900 text-white text-xs font-semibold hover:bg-espresso-800 flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh PNG untuk Cetak
                </a>
              )}

              {activeQrTable.qrToken && (
                <a
                  href={`${getCustomerWebUrl()}/m/${activeQrTable.qrToken}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 rounded-xl bg-amber-100 text-espresso-900 text-xs font-semibold hover:bg-amber-200 flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka Web Customer Meja {activeQrTable.number}
                </a>
              )}

              {canRegenerate && (
                <button
                  type="button"
                  disabled={regenerating}
                  onClick={() => handleRegenerateQr(activeQrTable)}
                  className="w-full py-2 rounded-xl border border-espresso-200 text-espresso-700 text-xs font-semibold hover:bg-espresso-50 flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`}
                  />
                  Regenerasi Token QR Baru
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
