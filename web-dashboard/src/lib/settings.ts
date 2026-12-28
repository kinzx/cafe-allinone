import { useCallback, useEffect, useState } from 'react';

export type ColorPalette = 'monochrome' | 'espresso' | 'slate';
export type PaperSize = '58mm' | '80mm';
export type PrintMode = 'browser' | 'rawbt';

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
