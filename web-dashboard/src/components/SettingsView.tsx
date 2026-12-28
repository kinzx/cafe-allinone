import { useState } from 'react';
import {
  Check,
  Monitor,
  Moon,
  Palette,
  Printer,
  RotateCcw,
  Sun,
} from 'lucide-react';
import {
  ColorPalette,
  DEFAULT_PRINTER_SETTINGS,
  DEFAULT_UI_SETTINGS,
  PaperSize,
  PrintMode,
  PrinterSettings,
  UiSettings,
  usePrinterSettings,
} from '../lib/settings';
import { THEME_STORAGE_KEY, useTheme } from '../lib/theme';
import { LiquidSelect } from './LiquidGlassPickers';

interface SettingsViewProps {
  uiSettings: UiSettings;
  onUpdateUiSettings: (next: UiSettings) => void;
}

const PALETTE_OPTIONS: {
  key: ColorPalette;
  label: string;
  desc: string;
  swatchLight: string;
  swatchDark: string;
}[] = [
  {
    key: 'monochrome',
    label: 'Monokrom',
    desc: 'Hitam putih liquid glass klasik',
    swatchLight: '#f1f1f3',
    swatchDark: '#09090b',
  },
  {
    key: 'espresso',
    label: 'Espresso',
    desc: 'Nuansa hangat krem & kopi gelap',
    swatchLight: '#f3ede5',
    swatchDark: '#1c1510',
  },
  {
    key: 'slate',
    label: 'Slate',
    desc: 'Nuansa dingin abu-biru modern',
    swatchLight: '#edf2f7',
    swatchDark: '#0f172a',
  },
];

export function SettingsView({
  uiSettings,
  onUpdateUiSettings,
}: SettingsViewProps) {
  const { isDark, setTheme } = useTheme();
  const { settings: printer, updateSettings: updatePrinter } =
    usePrinterSettings();

  const [draftPrinter, setDraftPrinter] = useState<PrinterSettings>(printer);
  const [notice, setNotice] = useState<string | null>(null);
  const [themePref, setThemePref] = useState<'light' | 'dark' | 'system'>(
    () => {
      try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') return stored;
      } catch {
        // ignore
      }
      return 'system';
    },
  );

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3000);
  };

  const handleSelectTheme = (mode: 'light' | 'dark' | 'system') => {
    setThemePref(mode);
    if (mode === 'system') {
      try {
        window.localStorage.removeItem(THEME_STORAGE_KEY);
      } catch {
        // ignore
      }
      const prefersDark =
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      setTheme(prefersDark ? 'dark' : 'light');
      try {
        window.localStorage.removeItem(THEME_STORAGE_KEY);
      } catch {
        // ignore
      }
      showNotice('Tema diatur mengikuti sistem perangkat.');
      return;
    }
    setTheme(mode);
    showNotice(
      mode === 'dark' ? 'Mode Gelap diaktifkan.' : 'Mode Terang diaktifkan.',
    );
  };

  const handleSavePrinter = (e: React.FormEvent) => {
    e.preventDefault();
    updatePrinter({
      ...draftPrinter,
      storeName: draftPrinter.storeName.trim() || 'CAFE ALL-IN-ONE',
      storeAddress: draftPrinter.storeAddress.trim(),
      receiptFooter: draftPrinter.receiptFooter.trim(),
    });
    showNotice('Pengaturan printer berhasil disimpan.');
  };

  const handleTestPrint = () => {
    updatePrinter(draftPrinter);
    window.setTimeout(() => window.print(), 80);
  };

  const handleResetAll = () => {
    setDraftPrinter(DEFAULT_PRINTER_SETTINGS);
    updatePrinter(DEFAULT_PRINTER_SETTINGS);
    onUpdateUiSettings(DEFAULT_UI_SETTINGS);
    handleSelectTheme('light');
    showNotice('Semua pengaturan dikembalikan ke default.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-950">
            Pengaturan Tema &amp; Printer
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Atur tampilan dashboard (mode, palet warna, animasi) dan konfigurasi
            struk printer thermal.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl liquid-pill text-xs font-semibold text-zinc-950 hover:bg-white"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Default
        </button>
      </div>

      {notice && (
        <div className="anim-fade-in p-3.5 rounded-2xl liquid-glass border border-black/10 text-xs font-semibold text-zinc-950 flex items-center gap-2">
          <Check className="w-4 h-4" />
          {notice}
        </div>
      )}

      {/* ==================== THEME & APPEARANCE ==================== */}
      <section className="liquid-glass rounded-3xl p-5 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl liquid-glass-dark text-white flex items-center justify-center shrink-0">
            <Palette className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-zinc-950">
              Tema &amp; Tampilan
            </h3>
            <p className="text-xs text-zinc-500">
              Preferensi disimpan otomatis di perangkat ini.
            </p>
          </div>
        </div>

        {/* Mode Terang / Gelap / Sistem */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-700">Mode Tampilan</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                {
                  key: 'light',
                  label: 'Mode Terang',
                  desc: 'Bersih & kontras tinggi',
                  icon: Sun,
                },
                {
                  key: 'dark',
                  label: 'Mode Gelap',
                  desc: 'Obsidian liquid glass',
                  icon: Moon,
                },
                {
                  key: 'system',
                  label: 'Ikuti Sistem',
                  desc: isDark ? 'Saat ini: Gelap' : 'Saat ini: Terang',
                  icon: Monitor,
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = themePref === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleSelectTheme(opt.key)}
                  className={`text-left p-3.5 rounded-2xl border transition flex items-center gap-3 ${
                    active
                      ? 'bg-zinc-950 text-white border-zinc-950'
                      : 'bg-white/70 border-black/10 text-zinc-900 hover:bg-white'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-white/15 text-white'
                        : 'bg-black/[0.06] text-zinc-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold leading-tight">
                      {opt.label}
                    </p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        active ? 'opacity-75' : 'text-zinc-500'
                      }`}
                    >
                      {opt.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Color Palette */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-700">Palet Warna</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {PALETTE_OPTIONS.map((p) => {
              const active = uiSettings.palette === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    onUpdateUiSettings({ ...uiSettings, palette: p.key });
                    showNotice(`Palet "${p.label}" diterapkan.`);
                  }}
                  className={`text-left p-3.5 rounded-2xl border transition flex items-center gap-3 ${
                    active
                      ? 'bg-zinc-950 text-white border-zinc-950'
                      : 'bg-white/70 border-black/10 text-zinc-900 hover:bg-white'
                  }`}
                >
                  <div className="flex -space-x-1.5 shrink-0">
                    <span
                      className="w-6 h-6 rounded-full border border-black/15"
                      style={{ backgroundColor: p.swatchLight }}
                    />
                    <span
                      className="w-6 h-6 rounded-full border border-white/25"
                      style={{ backgroundColor: p.swatchDark }}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold leading-tight">{p.label}</p>
                    <p
                      className={`text-[11px] mt-0.5 truncate ${
                        active ? 'opacity-75' : 'text-zinc-500'
                      }`}
                    >
                      {p.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Animation toggle */}
        <div className="pt-3 border-t border-black/10 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-zinc-950">
              Animasi Transisi
            </p>
            <p className="text-[11px] text-zinc-500">
              Matikan jika memakai tablet/perangkat spesifikasi rendah.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={uiSettings.animationsEnabled}
            onClick={() =>
              onUpdateUiSettings({
                ...uiSettings,
                animationsEnabled: !uiSettings.animationsEnabled,
              })
            }
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
              uiSettings.animationsEnabled
                ? 'bg-zinc-950 text-white'
                : 'liquid-pill text-zinc-700'
            }`}
          >
            {uiSettings.animationsEnabled ? 'Aktif' : 'Nonaktif'}
          </button>
        </div>
      </section>

      {/* ==================== PRINTER SETTINGS ==================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSavePrinter}
          className="lg:col-span-7 liquid-glass rounded-3xl p-5 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl liquid-glass-dark text-white flex items-center justify-center shrink-0">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-zinc-950">
                Pengaturan Printer Thermal
              </h3>
              <p className="text-xs text-zinc-500">
                Dipakai langsung saat mencetak struk di tab POS Kasir.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-600">
                Nama Toko (Header Struk)
              </label>
              <input
                type="text"
                value={draftPrinter.storeName}
                onChange={(e) =>
                  setDraftPrinter((prev) => ({
                    ...prev,
                    storeName: e.target.value,
                  }))
                }
                placeholder="CAFE ALL-IN-ONE"
                className="w-full rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-600">
                Ukuran Kertas
              </label>
              <LiquidSelect
                value={draftPrinter.paperSize}
                onChange={(val) =>
                  setDraftPrinter((prev) => ({
                    ...prev,
                    paperSize: val as PaperSize,
                  }))
                }
                options={[
                  { value: '58mm', label: '58mm (Thermal Standar)' },
                  { value: '80mm', label: '80mm (Thermal Lebar)' },
                ]}
                ariaLabel="Ukuran kertas thermal"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-zinc-600">
              Alamat / Nomor Kontak (Opsional)
            </label>
            <input
              type="text"
              value={draftPrinter.storeAddress}
              onChange={(e) =>
                setDraftPrinter((prev) => ({
                  ...prev,
                  storeAddress: e.target.value,
                }))
              }
              placeholder="Jl. Contoh No. 12 · 08xx-xxxx-xxxx"
              className="w-full rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-600">
                Footer Struk
              </label>
              <input
                type="text"
                value={draftPrinter.receiptFooter}
                onChange={(e) =>
                  setDraftPrinter((prev) => ({
                    ...prev,
                    receiptFooter: e.target.value,
                  }))
                }
                placeholder="Terima kasih atas kunjungan Anda"
                className="w-full rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-600">
                Mode Cetak
              </label>
              <LiquidSelect
                value={draftPrinter.printMode}
                onChange={(val) =>
                  setDraftPrinter((prev) => ({
                    ...prev,
                    printMode: val as PrintMode,
                  }))
                }
                options={[
                  { value: 'browser', label: 'Browser Print (USB / Driver)' },
                  { value: 'rawbt', label: 'RawBT (Android Bluetooth)' },
                ]}
                ariaLabel="Mode cetak"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-black/10 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-zinc-950">
                Auto-print Setelah Bayar
              </p>
              <p className="text-[11px] text-zinc-500">
                Otomatis membuka dialog cetak begitu transaksi POS berhasil.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draftPrinter.autoPrint}
              onClick={() =>
                setDraftPrinter((prev) => ({
                  ...prev,
                  autoPrint: !prev.autoPrint,
                }))
              }
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                draftPrinter.autoPrint
                  ? 'bg-zinc-950 text-white'
                  : 'liquid-pill text-zinc-700'
              }`}
            >
              {draftPrinter.autoPrint ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>

          {draftPrinter.printMode === 'rawbt' && (
            <div className="p-3 rounded-2xl bg-black/[0.04] border border-black/10 text-[11px] text-zinc-600">
              Untuk printer Bluetooth di tablet/HP Android, install aplikasi{' '}
              <strong>RawBT Print Service</strong> dan pilih sebagai printer
              default saat dialog cetak muncul.
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800"
            >
              Simpan Pengaturan Printer
            </button>
            <button
              type="button"
              onClick={handleTestPrint}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl liquid-pill text-zinc-950 text-xs font-semibold hover:bg-white"
            >
              <Printer className="w-3.5 h-3.5" />
              Tes Cetak Struk ({draftPrinter.paperSize})
            </button>
          </div>
        </form>

        {/* Live Thermal Receipt Preview */}
        <div className="lg:col-span-5 liquid-glass rounded-3xl p-5 space-y-3">
          <p className="text-xs font-bold text-zinc-950">
            Preview Struk ({draftPrinter.paperSize})
          </p>
          <div
            id="thermal-receipt"
            style={{
              maxWidth: draftPrinter.paperSize === '80mm' ? '300px' : '230px',
            }}
            className="mx-auto bg-white rounded-2xl border border-black/10 p-4 font-mono text-xs text-black space-y-2 shadow-sm"
          >
            <div className="text-center border-b border-dashed border-black/30 pb-2">
              <p className="font-bold text-sm">
                {draftPrinter.storeName || 'CAFE ALL-IN-ONE'}
              </p>
              {draftPrinter.storeAddress && (
                <p className="text-[10px]">{draftPrinter.storeAddress}</p>
              )}
              <p className="text-[10px]">
                {new Date().toLocaleString('id-ID')}
              </p>
            </div>
            <div className="text-[11px] space-y-0.5 border-b border-dashed border-black/30 pb-2">
              <div className="flex justify-between">
                <span>Order: #TEST01</span>
                <span>Meja 1</span>
              </div>
              <div className="flex justify-between">
                <span>Kasir: Admin</span>
                <span>CASH</span>
              </div>
            </div>
            <div className="space-y-1 border-b border-dashed border-black/30 pb-2">
              <div>
                <div>Caffe Latte</div>
                <div className="flex justify-between text-[11px]">
                  <span>1 x Rp 28.000</span>
                  <span>Rp 28.000</span>
                </div>
              </div>
            </div>
            <div className="flex justify-between font-bold">
              <span>TOTAL</span>
              <span>Rp 28.000</span>
            </div>
            <p className="text-center text-[10px] pt-2 border-t border-dashed border-black/30">
              {draftPrinter.receiptFooter || 'Terima kasih atas kunjungan Anda'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
