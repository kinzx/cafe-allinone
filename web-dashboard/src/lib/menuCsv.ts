import { MenuCategory, MenuItem } from './types';

export interface ParsedMenuImportRow {
  rowNumber: number;
  name: string;
  category?: string;
  price: number | null;
  active: boolean;
  description?: string;
  imageUrl?: string;
  errors: string[];
  isNewCategory: boolean;
}

export interface ParsedMenuCsvResult {
  rows: ParsedMenuImportRow[];
  hasDescriptionCol: boolean;
  hasImageCol: boolean;
  delimiter: ',' | ';';
  error?: string;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (/[",\r\n;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(filename: string, csvBody: string): void {
  const blob = new Blob([`\uFEFF${csvBody}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function exportMenusToCsv(
  menus: MenuItem[],
  categories: MenuCategory[],
): void {
  const catNameById = new Map(categories.map((c) => [c.id, c.name]));
  const header = ['nama', 'kategori', 'harga', 'status', 'deskripsi', 'gambar_url'];
  const lines = [header.join(',')];

  for (const menu of menus) {
    const catName = menu.categoryId ? (catNameById.get(menu.categoryId) ?? '') : '';
    const statusLabel = menu.active ? 'Aktif' : 'Nonaktif';
    lines.push(
      [
        escapeCsvCell(menu.name),
        escapeCsvCell(catName),
        escapeCsvCell(Math.round(menu.price)),
        escapeCsvCell(statusLabel),
        escapeCsvCell(menu.description ?? ''),
        escapeCsvCell(menu.imageUrl ?? ''),
      ].join(','),
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`menu-cafe-${stamp}.csv`, lines.join('\r\n'));
}

export function downloadMenuTemplateCsv(): void {
  const lines = [
    ['nama', 'kategori', 'harga', 'status', 'deskripsi', 'gambar_url'].join(','),
    [
      'Espresso',
      'Kopi',
      '20000',
      'Aktif',
      'Single shot espresso house blend',
      '',
    ]
      .map(escapeCsvCell)
      .join(','),
    [
      'Matcha Latte',
      'Non-Kopi',
      '30000',
      'Aktif',
      'Matcha dengan susu segar',
      '',
    ]
      .map(escapeCsvCell)
      .join(','),
    [
      'French Fries',
      'Snack',
      '22000',
      'Nonaktif',
      'Kentang goreng renyah',
      '',
    ]
      .map(escapeCsvCell)
      .join(','),
  ];
  triggerCsvDownload('template-import-menu.csv', lines.join('\r\n'));
}

function detectDelimiter(headerLine: string): ',' | ';' {
  let commas = 0;
  let semis = 0;
  let inQuotes = false;
  for (let i = 0; i < headerLine.length; i += 1) {
    const ch = headerLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ',') commas += 1;
      if (ch === ';') semis += 1;
    }
  }
  return semis > commas ? ';' : ',';
}

function parseCsvMatrix(text: string, delimiter: ',' | ';'): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const normalized = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function normalizeHeader(h: string): string {
  return h
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

function parsePrice(raw: string): number | null {
  const cleaned = raw.trim().replace(/^rp\.?\s*/i, '').replace(/\s+/g, '');
  if (!cleaned) return null;

  let normalized = cleaned;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    // Format Indonesia: 25.000 atau 25.000,50
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    // Format Internasional: 25,000 atau 25,000.50
    normalized = cleaned.replace(/,/g, '');
  } else if (/^\d+,\d{1,2}$/.test(cleaned)) {
    normalized = cleaned.replace(',', '.');
  }

  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100) / 100;
}

function parseStatus(raw: string): { valid: boolean; active: boolean } {
  const val = raw.trim().toLowerCase();
  if (!val) return { valid: true, active: true };
  if (['aktif', 'active', 'ya', 'yes', 'true', '1', 'tersedia', 'on'].includes(val)) {
    return { valid: true, active: true };
  }
  if (
    ['nonaktif', 'non-aktif', 'inactive', 'tidak', 'no', 'false', '0', 'habis', 'off'].includes(
      val,
    )
  ) {
    return { valid: true, active: false };
  }
  return { valid: false, active: true };
}

export function parseMenusCsv(
  text: string,
  existingCategories: MenuCategory[],
): ParsedMenuCsvResult {
  const trimmed = text.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    return {
      rows: [],
      hasDescriptionCol: false,
      hasImageCol: false,
      delimiter: ',',
      error: 'File CSV kosong.',
    };
  }

  const firstLine = trimmed.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = detectDelimiter(firstLine);
  const matrix = parseCsvMatrix(trimmed, delimiter);

  if (matrix.length < 2) {
    return {
      rows: [],
      hasDescriptionCol: false,
      hasImageCol: false,
      delimiter,
      error: 'File CSV harus memiliki baris header dan minimal 1 baris data.',
    };
  }

  const headers = matrix[0].map(normalizeHeader);
  const findCol = (aliases: string[]) =>
    headers.findIndex((h) => aliases.includes(h));

  const nameIdx = findCol(['nama', 'name', 'menu', 'namamenu', 'produk', 'item']);
  const catIdx = findCol(['kategori', 'category', 'jenis', 'group']);
  const priceIdx = findCol(['harga', 'price', 'hargajual', 'nominal']);
  const statusIdx = findCol(['status', 'active', 'aktif', 'tersedia']);
  const descIdx = findCol(['deskripsi', 'description', 'keterangan', 'note', 'catatan']);
  const imgIdx = findCol(['gambarurl', 'gambar', 'imageurl', 'image', 'foto', 'urlgambar']);

  if (nameIdx === -1 || priceIdx === -1) {
    return {
      rows: [],
      hasDescriptionCol: false,
      hasImageCol: false,
      delimiter,
      error:
        'Kolom wajib "nama" dan "harga" tidak ditemukan. Gunakan template CSV yang tersedia.',
    };
  }

  const existingCatKeys = new Set(
    existingCategories.map((c) => c.name.trim().toLowerCase()),
  );

  const parsedRows: ParsedMenuImportRow[] = [];

  for (let i = 1; i < matrix.length; i += 1) {
    const cells = matrix[i];
    const errors: string[] = [];

    const name = (cells[nameIdx] ?? '').trim();
    const category = catIdx !== -1 ? (cells[catIdx] ?? '').trim() : undefined;
    const rawPrice = (cells[priceIdx] ?? '').trim();
    const rawStatus = statusIdx !== -1 ? (cells[statusIdx] ?? '').trim() : '';
    const description = descIdx !== -1 ? (cells[descIdx] ?? '').trim() : undefined;
    const imageUrl = imgIdx !== -1 ? (cells[imgIdx] ?? '').trim() : undefined;

    if (!name) {
      errors.push('Nama menu wajib diisi');
    } else if (name.length > 150) {
      errors.push('Nama menu maksimal 150 karakter');
    }

    if (category && category.length > 100) {
      errors.push('Nama kategori maksimal 100 karakter');
    }

    const price = parsePrice(rawPrice);
    if (price === null) {
      errors.push(`Harga tidak valid ("${rawPrice || 'kosong'}")`);
    }

    const statusResult = parseStatus(rawStatus);
    if (!statusResult.valid) {
      errors.push(`Status tidak dikenali ("${rawStatus}")`);
    }

    const isNewCategory =
      Boolean(category) && !existingCatKeys.has(category!.toLowerCase());

    parsedRows.push({
      rowNumber: i + 1,
      name,
      category: category || undefined,
      price,
      active: statusResult.active,
      description,
      imageUrl,
      errors,
      isNewCategory,
    });
  }

  return {
    rows: parsedRows,
    hasDescriptionCol: descIdx !== -1,
    hasImageCol: imgIdx !== -1,
    delimiter,
  };
}
