import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Download,
  Loader2,
  MapPin,
  QrCode,
  RefreshCw,
} from 'lucide-react';
import { api } from '../lib/api';

export function AttendanceQrConfigCard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [qrToken, setQrToken] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [cafeLat, setCafeLat] = useState('');
  const [cafeLng, setCafeLng] = useState('');
  const [radiusMeters, setRadiusMeters] = useState('100');
  const [requireQrGps, setRequireQrGps] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const cfg = await api.getAttendanceQrConfig();
      setQrToken(cfg.qrToken);
      setCafeLat(cfg.cafeLat !== null ? String(cfg.cafeLat) : '');
      setCafeLng(cfg.cafeLng !== null ? String(cfg.cafeLng) : '');
      setRadiusMeters(String(cfg.radiusMeters));
      setRequireQrGps(cfg.requireQrGps);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat QR & GPS presensi',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    if (!qrToken) {
      setQrDataUrl(null);
      return;
    }
    QRCode.toDataURL(`CAFE_ATTENDANCE:${qrToken}`, { width: 280, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [qrToken]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Browser tidak mendukung GPS/Geolocation.');
      return;
    }
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCafeLat(pos.coords.latitude.toFixed(6));
        setCafeLng(pos.coords.longitude.toFixed(6));
        setNotice(
          `Lokasi terdeteksi (akurasi ±${Math.round(pos.coords.accuracy)} m). Klik Simpan Lokasi GPS.`,
        );
      },
      () => {
        setError('Izin lokasi ditolak atau GPS belum aktif.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const latNum = cafeLat.trim() ? Number(cafeLat) : null;
      const lngNum = cafeLng.trim() ? Number(cafeLng) : null;
      const radNum = Number(radiusMeters);
      if (latNum !== null && (Number.isNaN(latNum) || latNum < -90 || latNum > 90)) {
        setError('Latitude harus antara -90 dan 90.');
        return;
      }
      if (lngNum !== null && (Number.isNaN(lngNum) || lngNum < -180 || lngNum > 180)) {
        setError('Longitude harus antara -180 dan 180.');
        return;
      }
      if (Number.isNaN(radNum) || radNum < 10 || radNum > 5000) {
        setError('Radius harus antara 10 dan 5000 meter.');
        return;
      }
      const updated = await api.updateAttendanceQrConfig({
        cafeLat: latNum,
        cafeLng: lngNum,
        radiusMeters: Math.round(radNum),
        requireQrGps,
      });
      setQrToken(updated.qrToken);
      setNotice('Pengaturan QR & GPS presensi tersimpan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan');
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async () => {
    if (
      !window.confirm(
        'Buat ulang QR presensi? QR lama yang sudah dicetak tidak akan berlaku lagi.',
      )
    ) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated = await api.regenerateAttendanceQrToken();
      setQrToken(updated.qrToken);
      setNotice('Token QR presensi diperbarui.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui QR');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'qr-presensi-cafe.png';
    link.click();
  };

  if (loading) {
    return (
      <div className="liquid-glass rounded-3xl p-5 flex items-center gap-2 text-xs text-zinc-500">
        <Loader2 className="w-4 h-4 animate-spin" /> Memuat QR &amp; GPS
        presensi...
      </div>
    );
  }

  return (
    <section className="liquid-glass rounded-3xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl liquid-glass-dark text-white flex items-center justify-center shrink-0">
            <QrCode className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-zinc-950">
              QR &amp; Lokasi GPS Presensi
            </h3>
            <p className="text-xs text-zinc-500">
              Barista wajib mengaktifkan GPS dan memindai QR ini saat
              Clock-In / Clock-Out.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-black/[0.04] border border-black/10 text-xs font-semibold text-zinc-950">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-4 flex flex-col items-center gap-2.5">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="QR Presensi Cafe"
              className="w-44 h-44 rounded-2xl bg-white p-2 border border-black/10 shadow-sm"
            />
          ) : (
            <div className="w-44 h-44 rounded-2xl bg-black/[0.05] flex items-center justify-center text-xs text-zinc-500">
              QR tidak tersedia
            </div>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDownloadQr}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl liquid-pill text-[11px] font-semibold text-zinc-950 hover:bg-white"
            >
              <Download className="w-3.5 h-3.5" /> Unduh PNG
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleRegenerate}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl liquid-pill text-[11px] font-semibold text-zinc-950 hover:bg-white disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Regenerate
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="md:col-span-8 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-zinc-600">
                Latitude Cafe
              </span>
              <input
                type="text"
                value={cafeLat}
                onChange={(e) => setCafeLat(e.target.value)}
                placeholder="-6.200000"
                className="w-full rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950 tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-zinc-600">
                Longitude Cafe
              </span>
              <input
                type="text"
                value={cafeLng}
                onChange={(e) => setCafeLng(e.target.value)}
                placeholder="106.816666"
                className="w-full rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950 tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-zinc-600">
                Radius (meter)
              </span>
              <input
                type="number"
                min={10}
                max={5000}
                value={radiusMeters}
                onChange={(e) => setRadiusMeters(e.target.value)}
                className="w-full rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950 tabular-nums"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleUseMyLocation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl liquid-pill text-xs font-semibold text-zinc-950 hover:bg-white"
            >
              <MapPin className="w-3.5 h-3.5" />
              Ambil Lokasi Saya Saat Ini
            </button>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-800 cursor-pointer">
              <input
                type="checkbox"
                checked={requireQrGps}
                onChange={(e) => setRequireQrGps(e.target.checked)}
                className="rounded border-black/20"
              />
              Wajibkan QR &amp; GPS untuk staf
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : 'Simpan Lokasi GPS'}
          </button>
        </form>
      </div>
    </section>
  );
}
