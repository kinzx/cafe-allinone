import { useCallback, useEffect, useState } from 'react';

export type ColorPalette = 'monochrome' | 'espresso' | 'slate';
export type PaperSize = '58mm' | '80mm';
export type PrintMode = 'browser' | 'rawbt';
export type AppLanguage = 'id' | 'en';
export type NotificationTone = 'chime' | 'bell' | 'soft';

export interface PrinterSettings {
  storeName: string;
  storeAddress: string;
  receiptFooter: string;
  paperSize: PaperSize;
  printMode: PrintMode;
  autoPrint: boolean;
}

export interface UiSettings {
  palette: ColorPalette;
  animationsEnabled: boolean;
  language: AppLanguage;
  soundEnabled: boolean;
  soundTone: NotificationTone;
  vibrateEnabled: boolean;
}

const PRINTER_STORAGE_KEY = 'cafe_printer_settings';
const UI_STORAGE_KEY = 'cafe_ui_settings';

export const DEFAULT_PRINTER_SETTINGS: PrinterSettings = {
  storeName: 'CAFE ALL-IN-ONE',
  storeAddress: '',
  receiptFooter: 'Terima kasih atas kunjungan Anda',
  paperSize: '58mm',
  printMode: 'browser',
  autoPrint: false,
};

export const DEFAULT_UI_SETTINGS: UiSettings = {
  palette: 'monochrome',
  animationsEnabled: true,
  language: 'id',
  soundEnabled: true,
  soundTone: 'chime',
  vibrateEnabled: true,
};

export function getPrinterSettings(): PrinterSettings {
  if (typeof window === 'undefined') return DEFAULT_PRINTER_SETTINGS;
  try {
    const raw = window.localStorage.getItem(PRINTER_STORAGE_KEY);
    if (!raw) return DEFAULT_PRINTER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PrinterSettings>;
    return {
      ...DEFAULT_PRINTER_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_PRINTER_SETTINGS;
  }
}

export function savePrinterSettings(settings: PrinterSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRINTER_STORAGE_KEY, JSON.stringify(settings));
    document.documentElement.style.setProperty(
      '--receipt-width',
      settings.paperSize,
    );
  } catch {
    // ignore storage quota errors
  }
}

export function getUiSettings(): UiSettings {
  if (typeof window === 'undefined') return DEFAULT_UI_SETTINGS;
  try {
    const raw = window.localStorage.getItem(UI_STORAGE_KEY);
    if (!raw) return DEFAULT_UI_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UiSettings>;
    return {
      ...DEFAULT_UI_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_UI_SETTINGS;
  }
}

export function applyUiSettings(settings: UiSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-palette', settings.palette);
  root.setAttribute(
    'data-animations',
    settings.animationsEnabled ? 'on' : 'off',
  );
  root.lang = settings.language;
}

export function saveUiSettings(settings: UiSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
  applyUiSettings(settings);
}

export function playNotificationSound(
  overrideTone?: NotificationTone,
  force = false,
): void {
  const prefs = getUiSettings();
  if (!force && !prefs.soundEnabled) return;
  const tone = overrideTone ?? prefs.soundTone;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    if (tone === 'bell') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1046.5, now);
      osc.frequency.setValueAtTime(1318.5, now + 0.09);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);
    } else if (tone === 'soft') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.16);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.14);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch {
    // ignore autoplay restrictions before user gesture
  }
}

export function triggerNotificationVibration(force = false): boolean {
  const prefs = getUiSettings();
  if (!force && !prefs.vibrateEnabled) return false;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return false;
  }
  try {
    return navigator.vibrate([120, 60, 120]);
  } catch {
    return false;
  }
}

export function usePrinterSettings() {
  const [settings, setSettings] = useState<PrinterSettings>(() =>
    getPrinterSettings(),
  );

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--receipt-width',
      settings.paperSize,
    );
  }, [settings.paperSize]);

  const updateSettings = useCallback((next: PrinterSettings) => {
    setSettings(next);
    savePrinterSettings(next);
  }, []);

  return { settings, updateSettings };
}

export function useUiSettings() {
  const [settings, setSettings] = useState<UiSettings>(() => getUiSettings());

  useEffect(() => {
    applyUiSettings(settings);
  }, [settings]);

  const updateSettings = useCallback((next: UiSettings) => {
    setSettings(next);
    saveUiSettings(next);
  }, []);

  return { settings, updateSettings };
}
