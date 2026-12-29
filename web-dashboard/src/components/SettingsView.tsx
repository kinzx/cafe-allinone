import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Bluetooth,
  Check,
  Globe,
  Monitor,
  Moon,
  Palette,
  Printer,
  RefreshCw,
  RotateCcw,
  Sun,
  Usb,
  Vibrate,
  Volume2,
} from 'lucide-react';
import {
  AppLanguage,
  ColorPalette,
  DEFAULT_PRINTER_SETTINGS,
  DEFAULT_UI_SETTINGS,
  NotificationTone,
  PaperSize,
  PrintMode,
  PrinterSettings,
  UiSettings,
  playNotificationSound,
  triggerNotificationVibration,
  usePrinterSettings,
} from '../lib/settings';
import { THEME_STORAGE_KEY, useTheme } from '../lib/theme';
import { LiquidSelect } from './LiquidGlassPickers';

interface SettingsViewProps {
  uiSettings: UiSettings;
  onUpdateUiSettings: (next: UiSettings) => void;
}

interface UsbDeviceLike {
  productName?: string;
  manufacturerName?: string;
}

interface NavigatorWithPeripherals extends Navigator {
  usb?: {
    getDevices: () => Promise<UsbDeviceLike[]>;
    requestDevice: (opts: { filters: unknown[] }) => Promise<UsbDeviceLike>;
  };
  bluetooth?: {
    getAvailability?: () => Promise<boolean>;
  };
}

type PrinterStatusState = 'idle' | 'connected' | 'not_found' | 'unsupported';

const PALETTE_OPTIONS: {
  key: ColorPalette;
  labelId: string;
  labelEn: string;
  descId: string;
  descEn: string;
  swatchLight: string;
  swatchDark: string;
}[] = [
  {
    key: 'monochrome',
    labelId: 'Monokrom',
    labelEn: 'Monochrome',
    descId: 'Hitam putih liquid glass klasik',
    descEn: 'Classic black & white liquid glass',
    swatchLight: '#f1f1f3',
    swatchDark: '#09090b',
  },
  {
    key: 'espresso',
    labelId: 'Espresso',
    labelEn: 'Espresso',
    descId: 'Nuansa hangat krem & kopi gelap',
    descEn: 'Warm cream & dark roast tones',
    swatchLight: '#f3ede5',
    swatchDark: '#1c1510',
  },
  {
    key: 'slate',
    labelId: 'Slate',
    labelEn: 'Slate',
    descId: 'Nuansa dingin abu-biru modern',
    descEn: 'Cool modern slate tones',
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

  const isEn = uiSettings.language === 'en';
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

  // Printer connection status probe
  const [usbStatus, setUsbStatus] = useState<PrinterStatusState>('idle');
  const [usbNames, setUsbNames] = useState<string[]>([]);
  const [btStatus, setBtStatus] = useState<PrinterStatusState>('idle');
  const [checkingPrinter, setCheckingPrinter] = useState(false);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3500);
  };

  const checkConnectedPrinters = useCallback(async () => {
    setCheckingPrinter(true);
    const nav = navigator as NavigatorWithPeripherals;

    // Check WebUSB paired devices
    if (nav.usb && typeof nav.usb.getDevices === 'function') {
      try {
        const devices = await nav.usb.getDevices();
        if (devices.length > 0) {
          setUsbStatus('connected');
          setUsbNames(
            devices.map(
              (d) =>
                [d.manufacturerName, d.productName]
                  .filter(Boolean)
                  .join(' ') || 'USB Printer Device',
            ),
          );
        } else {
          setUsbStatus('not_found');
          setUsbNames([]);
        }
      } catch {
        setUsbStatus('not_found');
        setUsbNames([]);
      }
    } else {
      setUsbStatus('unsupported');
      setUsbNames([]);
    }

    // Check Web Bluetooth adapter availability
    if (nav.bluetooth && typeof nav.bluetooth.getAvailability === 'function') {
      try {
        const available = await nav.bluetooth.getAvailability();
        setBtStatus(available ? 'connected' : 'not_found');
      } catch {
        setBtStatus('not_found');
      }
    } else {
      setBtStatus('unsupported');
    }

    setCheckingPrinter(false);
  }, []);

  useEffect(() => {
    checkConnectedPrinters();
  }, [checkConnectedPrinters]);

  const handleRequestUsbPrinter = async () => {
    const nav = navigator as NavigatorWithPeripherals;
    if (!nav.usb || typeof nav.usb.requestDevice !== 'function') {
      showNotice(
        isEn
          ? 'WebUSB is not supported in this browser. Use Chrome/Edge or Test Print.'
          : 'WebUSB tidak didukung browser ini. Gunakan Chrome/Edge atau Tes Cetak.',
      );
      return;
    }
    try {
      const device = await nav.usb.requestDevice({ filters: [] });
      const label =
        [device.manufacturerName, device.productName]
          .filter(Boolean)
          .join(' ') || 'USB Printer';
      setUsbStatus('connected');
      setUsbNames((prev) => (prev.includes(label) ? prev : [...prev, label]));
      showNotice(
        isEn
          ? `USB device connected: ${label}`
          : `Perangkat USB terdeteksi: ${label}`,
      );
    } catch {
      // user cancelled picker
    }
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
      showNotice(
        isEn
          ? 'Theme follows your device setting.'
          : 'Tema diatur mengikuti sistem perangkat.',
      );
      return;
    }
    setTheme(mode);
    showNotice(
      mode === 'dark'
        ? isEn
          ? 'Dark mode enabled.'
          : 'Mode Gelap diaktifkan.'
        : isEn
          ? 'Light mode enabled.'
          : 'Mode Terang diaktifkan.',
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
    showNotice(
      isEn
        ? 'Printer settings saved.'
        : 'Pengaturan printer berhasil disimpan.',
    );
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
    showNotice(
      isEn
        ? 'All settings reset to default.'
        : 'Semua pengaturan dikembalikan ke default.',
    );
  };

  const renderStatusPill = (status: PrinterStatusState, btMode = false) => {
    if (status === 'connected') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-zinc-950 text-white text-[10px] font-bold">
          {btMode
            ? isEn
              ? 'Ready'
              : 'Bluetooth Aktif'
            : isEn
              ? 'Connected'
              : 'Terpasang'}
        </span>
      );
    }
    if (status === 'unsupported') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-zinc-200 text-zinc-700 text-[10px] font-semibold">
          {isEn ? 'Unsupported' : 'Tidak Didukung'}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full liquid-pill text-zinc-600 text-[10px] font-semibold">
        {btMode
          ? isEn
            ? 'Unavailable'
            : 'Tidak Aktif'
          : isEn
            ? 'Not Detected'
            : 'Belum Terdeteksi'}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-950">
            {isEn ? 'Settings' : 'Pengaturan'}
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            {isEn
              ? 'Theme, language, sound/vibration alerts, and thermal printer check.'
              : 'Atur tema, bahasa, suara & getar notifikasi, serta cek printer thermal.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl liquid-pill text-xs font-semibold text-zinc-950 hover:bg-white"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {isEn ? 'Reset Default' : 'Reset Default'}
        </button>
      </div>

      {notice && (
        <div className="anim-fade-in p-3.5 rounded-2xl liquid-glass border border-black/10 text-xs font-semibold text-zinc-950 flex items-center gap-2">
          <Check className="w-4 h-4" />
          {notice}
        </div>
      )}

      {/* ==================== THEME, LANGUAGE & APPEARANCE ==================== */}
      <section className="liquid-glass rounded-3xl p-5 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl liquid-glass-dark text-white flex items-center justify-center shrink-0">
            <Palette className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-zinc-950">
              {isEn ? 'Theme & Language' : 'Tema & Bahasa'}
            </h3>
            <p className="text-xs text-zinc-500">
              {isEn
                ? 'Preferences are saved automatically on this device.'
                : 'Preferensi disimpan otomatis di perangkat ini.'}
            </p>
          </div>
        </div>

        {/* Mode Terang / Gelap / Sistem */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-700">
            {isEn ? 'Display Mode' : 'Mode Tampilan'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                {
                  key: 'light',
                  label: isEn ? 'Light Mode' : 'Mode Terang',
                  desc: isEn ? 'Crisp & bright glass' : 'Bersih & kontras tinggi',
                  icon: Sun,
                },
                {
                  key: 'dark',
                  label: isEn ? 'Dark Mode' : 'Mode Gelap',
                  desc: 'Obsidian liquid glass',
                  icon: Moon,
                },
                {
                  key: 'system',
                  label: isEn ? 'Follow System' : 'Ikuti Sistem',
                  desc: isEn
                    ? `Current: ${isDark ? 'Dark' : 'Light'}`
                    : `Saat ini: ${isDark ? 'Gelap' : 'Terang'}`,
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
          <p className="text-xs font-semibold text-zinc-700">
            {isEn ? 'Color Palette' : 'Palet Warna'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {PALETTE_OPTIONS.map((p) => {
              const active = uiSettings.palette === p.key;
              const label = isEn ? p.labelEn : p.labelId;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    onUpdateUiSettings({ ...uiSettings, palette: p.key });
                    showNotice(
                      isEn
                        ? `Palette "${label}" applied.`
                        : `Palet "${label}" diterapkan.`,
                    );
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
                    <p className="text-xs font-bold leading-tight">{label}</p>
                    <p
                      className={`text-[11px] mt-0.5 truncate ${
                        active ? 'opacity-75' : 'text-zinc-500'
                      }`}
                    >
                      {isEn ? p.descEn : p.descId}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Language & Animations */}
        <div className="pt-3 border-t border-black/10 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Globe className="w-4 h-4 text-zinc-700 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-950">
                  {isEn ? 'Language' : 'Bahasa'}
                </p>
                <p className="text-[11px] text-zinc-500 truncate">
                  {isEn ? 'Menu & settings labels' : 'Bahasa menu & pengaturan'}
                </p>
              </div>
            </div>
            <LiquidSelect
              value={uiSettings.language}
              onChange={(val) => {
                const lang = val as AppLanguage;
                onUpdateUiSettings({ ...uiSettings, language: lang });
                showNotice(
                  lang === 'en'
                    ? 'Language switched to English.'
                    : 'Bahasa diubah ke Bahasa Indonesia.',
                );
              }}
              className="w-44 shrink-0"
              options={[
                { value: 'id', label: 'Bahasa Indonesia' },
                { value: 'en', label: 'English' },
              ]}
              ariaLabel={isEn ? 'Select language' : 'Pilih bahasa'}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-zinc-950">
                {isEn ? 'Transition Animations' : 'Animasi Transisi'}
              </p>
              <p className="text-[11px] text-zinc-500">
                {isEn
                  ? 'Disable for older tablets.'
                  : 'Matikan untuk tablet spesifikasi rendah.'}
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
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition shrink-0 ${
                uiSettings.animationsEnabled
                  ? 'bg-zinc-950 text-white'
                  : 'liquid-pill text-zinc-700'
              }`}
            >
              {uiSettings.animationsEnabled
                ? isEn
                  ? 'On'
                  : 'Aktif'
                : isEn
                  ? 'Off'
                  : 'Nonaktif'}
            </button>
          </div>
        </div>
      </section>

      {/* ==================== SOUND & VIBRATION ==================== */}
      <section className="liquid-glass rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl liquid-glass-dark text-white flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-zinc-950">
              {isEn ? 'Notification Sound & Vibration' : 'Suara Notifikasi & Getar'}
            </h3>
            <p className="text-xs text-zinc-500">
              {isEn
                ? 'Triggered when a new paid order arrives.'
                : 'Berbunyi / bergetar otomatis saat ada pesanan baru yang dibayar.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Sound control */}
          <div className="p-4 rounded-2xl bg-black/[0.03] border border-black/[0.08] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-zinc-950">
                <Volume2 className="w-4 h-4" />
                {isEn ? 'Notification Sound' : 'Suara Notifikasi'}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={uiSettings.soundEnabled}
                onClick={() =>
                  onUpdateUiSettings({
                    ...uiSettings,
                    soundEnabled: !uiSettings.soundEnabled,
                  })
                }
                className={`px-3.5 py-1 rounded-full text-xs font-bold transition ${
                  uiSettings.soundEnabled
                    ? 'bg-zinc-950 text-white'
                    : 'liquid-pill text-zinc-700'
                }`}
              >
                {uiSettings.soundEnabled
                  ? isEn
                    ? 'On'
                    : 'Aktif'
                  : isEn
                    ? 'Muted'
                    : 'Senyap'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <LiquidSelect
                value={uiSettings.soundTone}
                disabled={!uiSettings.soundEnabled}
                onChange={(val) => {
                  const tone = val as NotificationTone;
                  onUpdateUiSettings({ ...uiSettings, soundTone: tone });
                  playNotificationSound(tone, true);
                }}
                className="flex-1"
                options={[
                  { value: 'chime', label: isEn ? 'Chime (Default)' : 'Chime (Default)' },
                  { value: 'bell', label: isEn ? 'Bell (Bright)' : 'Bell (Nyaring)' },
                  { value: 'soft', label: isEn ? 'Soft (Gentle)' : 'Soft (Lembut)' },
                ]}
                ariaLabel={isEn ? 'Notification tone' : 'Nada notifikasi'}
              />
              <button
                type="button"
                onClick={() => playNotificationSound(uiSettings.soundTone, true)}
                className="px-3.5 py-2 rounded-xl liquid-pill text-xs font-semibold text-zinc-950 hover:bg-white shrink-0"
              >
                {isEn ? 'Test' : 'Tes Suara'}
              </button>
            </div>
          </div>

          {/* Vibration control */}
          <div className="p-4 rounded-2xl bg-black/[0.03] border border-black/[0.08] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-zinc-950">
                <Vibrate className="w-4 h-4" />
                {isEn ? 'Vibration Alert' : 'Getar Notifikasi'}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={uiSettings.vibrateEnabled}
                onClick={() =>
                  onUpdateUiSettings({
                    ...uiSettings,
                    vibrateEnabled: !uiSettings.vibrateEnabled,
                  })
                }
                className={`px-3.5 py-1 rounded-full text-xs font-bold transition ${
                  uiSettings.vibrateEnabled
                    ? 'bg-zinc-950 text-white'
                    : 'liquid-pill text-zinc-700'
                }`}
              >
                {uiSettings.vibrateEnabled
                  ? isEn
                    ? 'On'
                    : 'Aktif'
                  : isEn
                    ? 'Off'
                    : 'Nonaktif'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-zinc-500">
                {isEn
                  ? 'Works best on Android phones/tablets.'
                  : 'Berfungsi optimal di HP/tablet Android.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  const ok = triggerNotificationVibration(true);
                  showNotice(
                    ok
                      ? isEn
                        ? 'Vibration triggered.'
                        : 'Getar diuji.'
                      : isEn
                        ? 'Vibration is not supported on this device/browser.'
                        : 'Perangkat/browser ini tidak mendukung fitur getar.',
                  );
                }}
                className="px-3.5 py-2 rounded-xl liquid-pill text-xs font-semibold text-zinc-950 hover:bg-white shrink-0"
              >
                {isEn ? 'Test' : 'Tes Getar'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== PRINTER SETTINGS & STATUS CHECK ==================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSavePrinter}
          className="lg:col-span-7 liquid-glass rounded-3xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl liquid-glass-dark text-white flex items-center justify-center shrink-0">
                <Printer className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-zinc-950">
                  {isEn ? 'Thermal Printer Settings' : 'Pengaturan Printer Thermal'}
                </h3>
                <p className="text-xs text-zinc-500">
                  {isEn
                    ? 'Used across POS Cashier, QR confirmation & receipt popups.'
                    : 'Dipakai langsung saat mencetak nota POS & order QR.'}
                </p>
              </div>
            </div>
          </div>

          {/* Printer Connection Check Panel */}
          <div className="p-4 rounded-2xl bg-black/[0.03] border border-black/[0.08] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-zinc-950">
                {isEn ? 'Check Printer Status' : 'Cek Koneksi Printer'}
              </p>
              <button
                type="button"
                onClick={checkConnectedPrinters}
                disabled={checkingPrinter}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg liquid-pill text-[11px] font-semibold text-zinc-900 hover:bg-white disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3 h-3 ${checkingPrinter ? 'animate-spin' : ''}`}
                />
                {isEn ? 'Re-check' : 'Cek Ulang'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-white/75 border border-black/10 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-950">
                    <Usb className="w-3.5 h-3.5" /> Printer USB
                  </span>
                  {renderStatusPill(usbStatus)}
                </div>
                {usbNames.length > 0 && (
                  <p className="text-[11px] text-zinc-600 truncate">
                    {usbNames.join(', ')}
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleRequestUsbPrinter}
                  className="text-[11px] font-semibold text-zinc-900 underline"
                >
                  {isEn ? 'Detect / Pair USB Printer' : 'Deteksi / Pilih Printer USB'}
                </button>
              </div>

              <div className="p-3 rounded-xl bg-white/75 border border-black/10 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-950">
                    <Bluetooth className="w-3.5 h-3.5" /> Bluetooth
                  </span>
                  {renderStatusPill(btStatus, true)}
                </div>
                <p className="text-[11px] text-zinc-500">
                  {btStatus === 'connected'
                    ? isEn
                      ? 'Bluetooth adapter ready for RawBT.'
                      : 'Adapter siap (gunakan RawBT di Android).'
                    : isEn
                      ? 'Use RawBT app on Android or USB driver.'
                      : 'Gunakan driver USB di PC atau RawBT di Android.'}
                </p>
              </div>
            </div>

            <p className="text-[11px] text-zinc-500">
              {isEn
                ? 'Note: Standard OS-installed USB printers are verified via "Test Print Receipt" below.'
                : 'Catatan: Printer USB yang terpasang via driver Windows/Mac bisa dipastikan dengan tombol "Tes Cetak Struk" di bawah.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-600">
                {isEn ? 'Store Name (Receipt Header)' : 'Nama Toko (Header Struk)'}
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
                {isEn ? 'Paper Size' : 'Ukuran Kertas'}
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
              {isEn ? 'Address / Contact (Optional)' : 'Alamat / Nomor Kontak (Opsional)'}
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
                {isEn ? 'Receipt Footer' : 'Footer Struk'}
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
                {isEn ? 'Print Mode' : 'Mode Cetak'}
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
                {isEn ? 'Auto-print After Payment' : 'Auto-print Setelah Bayar'}
              </p>
              <p className="text-[11px] text-zinc-500">
                {isEn
                  ? 'Automatically opens print dialog once an order is paid.'
                  : 'Otomatis membuka dialog cetak begitu transaksi dibayar.'}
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
              {draftPrinter.autoPrint
                ? isEn
                  ? 'On'
                  : 'Aktif'
                : isEn
                  ? 'Off'
                  : 'Nonaktif'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800"
            >
              {isEn ? 'Save Printer Settings' : 'Simpan Pengaturan Printer'}
            </button>
            <button
              type="button"
              onClick={handleTestPrint}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl liquid-pill text-zinc-950 text-xs font-semibold hover:bg-white"
            >
              <Printer className="w-3.5 h-3.5" />
              {isEn
                ? `Test Print Receipt (${draftPrinter.paperSize})`
                : `Tes Cetak Struk (${draftPrinter.paperSize})`}
            </button>
          </div>
        </form>

        {/* Live Thermal Receipt Preview */}
        <div className="lg:col-span-5 liquid-glass rounded-3xl p-5 space-y-3">
          <p className="text-xs font-bold text-zinc-950">
            {isEn
              ? `Receipt Preview (${draftPrinter.paperSize})`
              : `Preview Struk (${draftPrinter.paperSize})`}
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
