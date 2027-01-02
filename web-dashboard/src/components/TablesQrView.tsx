import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Download,
  ExternalLink,
  Loader2,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { api, getCustomerWebUrl } from '../lib/api';
import {
  generateQrCardDataUrl,
  QR_CARD_META,
  QrCardLayout,
} from '../lib/qrCardCanvas';
import { CafeTable, TableStatus, UserRole } from '../lib/types';
import { LiquidSelect } from './LiquidGlassPickers';

interface TablesQrViewProps {
  role: UserRole;
}

const TABLE_STATUS_STYLE: Record<TableStatus, string> = {
  kosong: 'bg-white text-zinc-700 border border-black/10',
  terisi: 'bg-zinc-950 text-white',
  menunggu_konfirmasi: 'bg-zinc-700 text-white',
  menunggu_bayar: 'bg-zinc-800 text-white',
  selesai: 'bg-zinc-200 text-zinc-800',
};

export function TablesQrView({ role }: TablesQrViewProps) {
  const canManageStatus =
    role === 'owner' ||
    role === 'manager' ||
    role === 'kasir' ||
    role === 'barista';
  const canManageTables = role === 'owner' || role === 'manager';

  const [tables, setTables] = useState<CafeTable[]>([]);
  const [filterMode, setFilterMode] = useState<'all' | 'meeting' | 'regular'>(
    'all',
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeQrTable, setActiveQrTable] = useState<CafeTable | null>(null);
  const [qrCardLayout, setQrCardLayout] = useState<QrCardLayout>('landscape');
  const [qrImageUrl, setQrImageUrl] = useState<string | null>(null);
  const [qrRendering, setQrRendering] = useState(false);
  const [showRawLink, setShowRawLink] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  // Add table form
  const [newNumber, setNewNumber] = useState('');
  const [newArea, setNewArea] = useState('Indoor');
  const [newCapacity, setNewCapacity] = useState('4');
  const [newIsMeeting, setNewIsMeeting] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadTables = useCallback(async () => {
    try {
      const data = await api.getTables();
      setTables(data);
      const maxNum = data.reduce((max, t) => Math.max(max, t.number), 0);
      setNewNumber(String(maxNum + 1));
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
    let cancelled = false;
    setShowRawLink(false);
    if (!activeQrTable?.qrToken) {
      setQrImageUrl(null);
      setQrRendering(false);
      return;
    }
    const url = `${getCustomerWebUrl()}/m/${activeQrTable.qrToken}`;
    setQrRendering(true);
    generateQrCardDataUrl(activeQrTable, url, qrCardLayout)
      .then((dataUrl) => {
        if (!cancelled) setQrImageUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrImageUrl(null);
      })
      .finally(() => {
        if (!cancelled) setQrRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeQrTable, qrCardLayout]);

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(newNumber);
    if (Number.isNaN(num) || num < 1) return;
    setSaving(true);
    setError(null);
    try {
      await api.createTable({
        number: num,
        area: newArea.trim() || 'Indoor',
        capacity: Number(newCapacity) || 4,
        isMeetingRoom: newIsMeeting,
      });
      setNewIsMeeting(false);
      await loadTables();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah meja');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMeeting = async (table: CafeTable) => {
    try {
      await api.updateTable(table.id, {
        isMeetingRoom: !table.isMeetingRoom,
      });
      await loadTables();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mengubah status rapat meja',
      );
    }
  };

  const handleRemoveTable = async (table: CafeTable) => {
    if (!window.confirm(`Hapus Meja ${table.number} dari daftar aktif?`)) {
      return;
    }
    try {
      await api.removeTable(table.id);
      if (activeQrTable?.id === table.id) {
        setActiveQrTable(null);
      }
      await loadTables();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus meja');
    }
  };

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

  const meetingCount = tables.filter((t) => t.isMeetingRoom).length;
  const filteredTables = tables.filter((t) => {
    if (filterMode === 'meeting') return t.isMeetingRoom;
    if (filterMode === 'regular') return !t.isMeetingRoom;
    return true;
  });

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-zinc-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memuat daftar
        meja...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-zinc-950">
          Manajemen Meja &amp; QR Code
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          {tables.length} meja aktif ({meetingCount} bisa untuk rapat) · Tambah,
          kurangi, atur ruang rapat, dan cetak QR meja.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}

      {/* Add New Table Form (Owner/Manager) */}
      {canManageTables && (
        <form
          onSubmit={handleCreateTable}
          className="liquid-glass rounded-3xl p-5 space-y-3"
        >
          <h3 className="font-bold text-sm text-zinc-950 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Tambah Meja Baru
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
            <input
              type="number"
              required
              min={1}
              max={999}
              value={newNumber}
              onChange={(e) => setNewNumber(e.target.value)}
              placeholder="Nomor Meja"
              className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
            />
            <input
              type="text"
              value={newArea}
              onChange={(e) => setNewArea(e.target.value)}
              placeholder="Area (Indoor / Outdoor / VIP)"
              className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
            />
            <input
              type="number"
              min={1}
              max={100}
              value={newCapacity}
              onChange={(e) => setNewCapacity(e.target.value)}
              placeholder="Kapasitas kursi"
              className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
            />
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/70 border border-black/10 text-xs font-semibold text-zinc-900 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={newIsMeeting}
                onChange={(e) => setNewIsMeeting(e.target.checked)}
                className="w-4 h-4 accent-zinc-950 rounded"
              />
              Bisa untuk Rapat
            </label>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : 'Tambah Meja & Buat QR'}
          </button>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterMode('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
            filterMode === 'all'
              ? 'liquid-glass-dark text-white'
              : 'liquid-pill text-zinc-700 hover:bg-white'
          }`}
        >
          Semua ({tables.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('meeting')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 ${
            filterMode === 'meeting'
              ? 'liquid-glass-dark text-white'
              : 'liquid-pill text-zinc-700 hover:bg-white'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          Bisa untuk Rapat ({meetingCount})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('regular')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
            filterMode === 'regular'
              ? 'liquid-glass-dark text-white'
              : 'liquid-pill text-zinc-700 hover:bg-white'
          }`}
        >
          Reguler ({tables.length - meetingCount})
        </button>
      </div>

      {/* Table Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredTables.map((table) => (
          <div
            key={table.id}
            className="min-w-0 liquid-glass rounded-3xl p-4 space-y-3 transition-all duration-150 hover:shadow-md hover:-translate-y-0.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="font-bold text-base text-zinc-950">
                    Meja {table.number}
                  </h3>
                  {table.isMeetingRoom && (
                    <span className="px-2 py-0.5 rounded-full bg-zinc-950 text-white text-[10px] font-semibold flex items-center gap-1">
                      <Briefcase className="w-2.5 h-2.5" />
                      Rapat
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {table.area || 'Umum'} · {table.capacity} kursi
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize shrink-0 ${TABLE_STATUS_STYLE[table.status]}`}
              >
                {table.status.replace('_', ' ')}
              </span>
            </div>

            <div className="flex items-center gap-2 pt-1 min-w-0">
              {canManageStatus && (
                <LiquidSelect
                  value={table.status}
                  onChange={(val) =>
                    handleStatusChange(table.id, val as TableStatus)
                  }
                  className="flex-1 min-w-0"
                  options={[
                    { value: 'kosong', label: 'Kosong' },
                    { value: 'terisi', label: 'Terisi' },
                    { value: 'menunggu_bayar', label: 'Menunggu Bayar' },
                    { value: 'selesai', label: 'Selesai' },
                  ]}
                  ariaLabel="Status meja"
                />
              )}

              <button
                type="button"
                onClick={() => setActiveQrTable(table)}
                className="shrink-0 px-3 py-1.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 flex items-center gap-1 whitespace-nowrap"
              >
                <QrCode className="w-3.5 h-3.5" />
                QR
              </button>
            </div>

            {canManageTables && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/[0.08]">
                <button
                  type="button"
                  onClick={() => handleToggleMeeting(table)}
                  className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-semibold transition flex items-center justify-center gap-1 ${
                    table.isMeetingRoom
                      ? 'bg-zinc-950 text-white'
                      : 'liquid-pill text-zinc-700 hover:bg-white'
                  }`}
                >
                  <Briefcase className="w-3 h-3" />
                  {table.isMeetingRoom ? 'Bisa Rapat: Ya' : 'Bisa Rapat: Tidak'}
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveTable(table)}
                  className="p-1.5 rounded-xl border border-black/15 text-zinc-600 hover:bg-zinc-950 hover:text-white transition"
                  title={`Hapus Meja ${table.number}`}
                  aria-label={`Hapus Meja ${table.number}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* QR Modal */}
      {activeQrTable && (
        <div
          className="fixed inset-0 !m-0 z-50 bg-black/55 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveQrTable(null);
          }}
        >
          <div
            className={`w-full my-auto liquid-glass rounded-[2rem] p-5 sm:p-6 space-y-4 text-center relative animate-modal-in ${
              qrCardLayout === 'landscape'
                ? 'max-w-2xl'
                : qrCardLayout === 'portrait'
                  ? 'max-w-md'
                  : 'max-w-sm'
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveQrTable(null)}
              className="absolute right-4 top-4 p-1.5 rounded-xl text-zinc-500 hover:bg-black/5"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="px-6">
              <h3 className="font-bold text-lg text-zinc-950">
                Kartu QR Meja {activeQrTable.number}
              </h3>
              <p className="text-xs text-zinc-500">
                {activeQrTable.area || 'Indoor'} · {activeQrTable.capacity}{' '}
                kursi
                {activeQrTable.isMeetingRoom ? ' · Bisa untuk Rapat' : ''}
              </p>
            </div>

            {/* Layout Selector */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {(['landscape', 'portrait', 'plain'] as QrCardLayout[]).map(
                (layoutKey) => {
                  const meta = QR_CARD_META[layoutKey];
                  const active = qrCardLayout === layoutKey;
                  return (
                    <button
                      key={layoutKey}
                      type="button"
                      onClick={() => setQrCardLayout(layoutKey)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                        active
                          ? 'liquid-glass-dark text-white'
                          : 'liquid-pill text-zinc-700 hover:bg-white'
                      }`}
                    >
                      {meta.label}
                    </button>
                  );
                },
              )}
            </div>

            {/* Live Card Preview & Print Target */}
            <div className="space-y-1.5">
              <div
                id="qr-card-print-area"
                className={`mx-auto rounded-2xl overflow-hidden flex items-center justify-center ${
                  qrCardLayout === 'landscape'
                    ? 'w-full aspect-[1200/680]'
                    : qrCardLayout === 'portrait'
                      ? 'w-full max-w-[290px] aspect-[720/1120]'
                      : 'w-56 h-56'
                }`}
              >
                {qrRendering && !qrImageUrl ? (
                  <div className="flex items-center justify-center gap-2 text-xs text-zinc-500 py-10">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Menyiapkan desain...
                  </div>
                ) : qrImageUrl ? (
                  <img
                    src={qrImageUrl}
                    alt={`Kartu QR Meja ${activeQrTable.number} (${QR_CARD_META[qrCardLayout].label})`}
                    className={`w-full h-full object-contain rounded-xl shadow-md border border-black/10 transition-opacity ${
                      qrRendering ? 'opacity-60' : 'opacity-100'
                    }`}
                  />
                ) : null}
              </div>
              <p className="text-[11px] text-zinc-500">
                {QR_CARD_META[qrCardLayout].printHint} · Resolusi tinggi 2× PNG
              </p>
            </div>

            {activeQrTable.qrToken && (
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setShowRawLink((v) => !v)}
                  className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 underline"
                >
                  {showRawLink ? 'Sembunyikan Link QR' : 'Tampilkan Link QR'}
                </button>
                {showRawLink && (
                  <p className="text-[11px] font-mono text-zinc-600 break-all bg-black/[0.04] p-2.5 rounded-xl animate-fade-in">
                    {getCustomerWebUrl()}/m/{activeQrTable.qrToken}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {qrImageUrl && (
                  <a
                    href={qrImageUrl}
                    download={`qr-meja-${activeQrTable.number}-${QR_CARD_META[qrCardLayout].suffix}.png`}
                    className="w-full py-2.5 px-3 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Unduh{' '}
                    {qrCardLayout === 'plain' ? 'QR (PNG)' : 'Kartu QR (PNG)'}
                  </a>
                )}

                {qrImageUrl && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full py-2.5 px-3 rounded-xl liquid-pill text-zinc-950 text-xs font-semibold hover:bg-white flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Cetak Kartu
                  </button>
                )}
              </div>

              {activeQrTable.qrToken && (
                <a
                  href={`${getCustomerWebUrl()}/m/${activeQrTable.qrToken}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 rounded-xl liquid-pill text-zinc-950 text-xs font-semibold hover:bg-white flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka Web Customer Meja {activeQrTable.number}
                </a>
              )}

              {canManageTables && (
                <button
                  type="button"
                  disabled={regenerating}
                  onClick={() => handleRegenerateQr(activeQrTable)}
                  className="w-full py-2 rounded-xl border border-black/15 text-zinc-700 text-xs font-semibold hover:bg-black/5 flex items-center justify-center gap-1.5 disabled:opacity-60"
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
