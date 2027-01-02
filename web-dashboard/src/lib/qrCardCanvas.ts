import QRCode from 'qrcode';
import { CafeTable } from './types';

export type QrCardLayout = 'landscape' | 'portrait' | 'plain';

export interface TutorialStep {
  number: string;
  title: string;
  descLandscape: string;
  descPortrait: string;
}

export const QR_TUTORIAL_STEPS: TutorialStep[] = [
  {
    number: '1',
    title: 'Scan QR Code',
    descLandscape: 'Arahkan kamera HP ke kode QR di samping.',
    descPortrait: 'Arahkan kamera HP ke kode QR di atas.',
  },
  {
    number: '2',
    title: 'Pilih Menu',
    descLandscape: 'Tambahkan makanan, minuman & catatan.',
    descPortrait: 'Tambahkan makanan, minuman & catatan.',
  },
  {
    number: '3',
    title: 'Bayar Pesanan',
    descLandscape: 'Bayar praktis lewat QRIS atau di kasir.',
    descPortrait: 'Bayar praktis lewat QRIS atau di kasir.',
  },
  {
    number: '4',
    title: 'Tunggu Pesanan',
    descLandscape: 'Pantau status & pesanan diantar ke meja.',
    descPortrait: 'Pantau status & pesanan diantar ke meja.',
  },
];

export const QR_CARD_META: Record<
  QrCardLayout,
  { label: string; sizeLabel: string; printHint: string; suffix: string }
> = {
  landscape: {
    label: 'Horizontal',
    sizeLabel: '1200 × 680 px',
    printHint: 'Rekomendasi cetak: 18 × 10 cm (stiker / akrilik meja)',
    suffix: 'horizontal',
  },
  portrait: {
    label: 'Vertikal',
    sizeLabel: '720 × 1120 px',
    printHint: 'Rekomendasi cetak: 10 × 16 cm (table tent / A6)',
    suffix: 'vertikal',
  },
  plain: {
    label: 'QR Polos',
    sizeLabel: '600 × 600 px',
    printHint: 'Hanya kode QR tanpa teks tutorial',
    suffix: 'qr',
  },
};

const FONT_STACK =
  '"Inter", "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawLogo(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  darkBg: boolean,
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, size * 0.24);
  ctx.fillStyle = darkBg ? '#ffffff' : '#09090b';
  ctx.fill();
  ctx.clip();

  if (logoImg) {
    ctx.drawImage(logoImg, x, y, size, size);
  } else {
    ctx.fillStyle = darkBg ? '#09090b' : '#ffffff';
    ctx.font = `800 ${Math.round(size * 0.52)}px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('C', x + size / 2, y + size / 2 + 1);
  }
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, size * 0.24);
  ctx.strokeStyle = darkBg ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function extractHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url.replace(/^https?:\/\//, '').split('/')[0] || '';
  }
}

function drawCutBorder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  radius: number,
) {
  // Subtle crisp outer frame so stickers look polished and are easy to trim
  drawRoundedRect(ctx, 1, 1, w - 2, h - 2, radius);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawQrPanel(
  ctx: CanvasRenderingContext2D,
  qrImg: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  pad: number,
  radius: number,
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, radius);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (qrImg) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qrImg, x + pad, y + pad, size - pad * 2, size - pad * 2);
  }
  ctx.restore();
}

function drawBadgePill(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  bgColor: string,
  textColor: string,
  borderColor?: string,
  fontSize = 15,
  height = 34,
) {
  ctx.save();
  ctx.font = `700 ${fontSize}px ${FONT_STACK}`;
  const metrics = ctx.measureText(text);
  const pillW = metrics.width + 36;
  const pillX = centerX - pillW / 2;

  drawRoundedRect(ctx, pillX, y, pillW, height, height / 2);
  ctx.fillStyle = bgColor;
  ctx.fill();
  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, centerX, y + height / 2 + 0.5);
  ctx.restore();
}

async function renderLandscapeCard(
  table: CafeTable,
  url: string,
  qrDataUrl: string,
  logoImg: HTMLImageElement | null,
): Promise<string> {
  const W = 1200;
  const H = 680;
  const SCALE = 2;

  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return qrDataUrl;

  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = 'top';

  const qrImg = await loadImage(qrDataUrl);
  drawCutBorder(ctx, W, H, 36);

  // Subtle decorative corner grid inside left column
  ctx.save();
  drawRoundedRect(ctx, 18, 18, 690, H - 36, 26);
  ctx.fillStyle = '#fafafa';
  ctx.fill();
  ctx.strokeStyle = '#e4e4e7';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Left Column: Brand + Tutorial
  const lx = 58;
  const leftMaxW = 610;

  drawLogo(ctx, logoImg, lx, 52, 62, false);

  ctx.fillStyle = '#09090b';
  ctx.font = `800 28px ${FONT_STACK}`;
  ctx.fillText('Cafe All-in-One', lx + 80, 56);

  ctx.fillStyle = '#52525b';
  ctx.font = `600 15px ${FONT_STACK}`;
  ctx.fillText('SELF-ORDER · PESAN LANGSUNG DARI MEJA', lx + 80, 91);

  // Headline
  ctx.fillStyle = '#09090b';
  ctx.font = `800 40px ${FONT_STACK}`;
  ctx.fillText('Cara Pesan', lx, 144);

  // Underline accent
  drawRoundedRect(ctx, lx, 198, 72, 6, 3);
  ctx.fillStyle = '#09090b';
  ctx.fill();

  drawRoundedRect(ctx, lx + 82, 200, leftMaxW - 82, 2, 1);
  ctx.fillStyle = '#e4e4e7';
  ctx.fill();

  // 4 Numbered Tutorial Steps
  let sy = 228;
  const rowGap = 86;
  QR_TUTORIAL_STEPS.forEach((step, idx) => {
    const circleSize = 44;
    drawRoundedRect(ctx, lx, sy + 2, circleSize, circleSize, 14);
    ctx.fillStyle = '#09090b';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 20px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(step.number, lx + circleSize / 2, sy + 2 + circleSize / 2 + 1);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#09090b';
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.fillText(step.title, lx + 64, sy - 1);

    ctx.fillStyle = '#52525b';
    ctx.font = `500 17px ${FONT_STACK}`;
    ctx.fillText(
      fitText(ctx, step.descLandscape, leftMaxW - 64),
      lx + 64,
      sy + 28,
    );

    if (idx < QR_TUTORIAL_STEPS.length - 1) {
      ctx.fillStyle = '#e4e4e7';
      ctx.fillRect(lx + 64, sy + 64, leftMaxW - 64, 1);
    }

    sy += rowGap;
  });

  // Bottom footer pill on left column
  drawRoundedRect(ctx, lx, 578, leftMaxW, 48, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#d4d4d8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#18181b';
  ctx.font = `600 16px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'Tanpa install aplikasi   ·   Tanpa login   ·   Langsung masuk ke dapur',
    lx + leftMaxW / 2,
    602,
  );
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // Right Column: Dark High-Contrast QR Panel
  const rx = 728;
  const ry = 18;
  const rw = W - rx - 18;
  const rh = H - 36;
  const rCenterX = rx + rw / 2;

  ctx.save();
  drawRoundedRect(ctx, rx, ry, rw, rh, 26);
  ctx.fillStyle = '#09090b';
  ctx.fill();
  ctx.restore();

  // Top label pill
  drawBadgePill(
    ctx,
    'SCAN UNTUK PESAN',
    rCenterX,
    ry + 36,
    'rgba(255,255,255,0.12)',
    '#ffffff',
    'rgba(255,255,255,0.28)',
    14,
    34,
  );

  // White QR container
  const qrSize = 330;
  const qrX = rCenterX - qrSize / 2;
  const qrY = ry + 94;
  drawQrPanel(ctx, qrImg, qrX, qrY, qrSize, 18, 26);

  // Table Number
  const tableLabel = `MEJA ${table.number}`;
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 54px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(fitText(ctx, tableLabel, rw - 48), rCenterX, qrY + qrSize + 28);

  // Area & Capacity
  const areaText = `${table.area || 'Indoor'} · ${table.capacity} Kursi`;
  ctx.fillStyle = '#d4d4d8';
  ctx.font = `600 18px ${FONT_STACK}`;
  ctx.fillText(fitText(ctx, areaText, rw - 48), rCenterX, qrY + qrSize + 92);

  // Optional meeting room badge
  if (table.isMeetingRoom) {
    drawBadgePill(
      ctx,
      '●  RUANG RAPAT',
      rCenterX,
      qrY + qrSize + 126,
      '#ffffff',
      '#09090b',
      undefined,
      13,
      30,
    );
  }

  // Domain hint at bottom
  const host = extractHost(url);
  if (host) {
    ctx.fillStyle = '#a1a1aa';
    ctx.font = `500 14px ${FONT_STACK}`;
    ctx.fillText(fitText(ctx, host, rw - 48), rCenterX, ry + rh - 38);
  }

  return canvas.toDataURL('image/png');
}

async function renderPortraitCard(
  table: CafeTable,
  url: string,
  qrDataUrl: string,
  logoImg: HTMLImageElement | null,
): Promise<string> {
  const W = 720;
  const H = 1120;
  const SCALE = 2;

  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return qrDataUrl;

  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = 'top';

  const qrImg = await loadImage(qrDataUrl);
  drawCutBorder(ctx, W, H, 36);

  // Top dark header panel
  const pad = 20;
  const headerH = 226;
  drawRoundedRect(ctx, pad, pad, W - pad * 2, headerH, 26);
  ctx.fillStyle = '#09090b';
  ctx.fill();

  const centerX = W / 2;

  // Brand row inside top header
  const logoSize = 48;
  ctx.font = `800 24px ${FONT_STACK}`;
  const brandWidth = ctx.measureText('Cafe All-in-One').width;
  const rowW = logoSize + 14 + brandWidth;
  const rowX = centerX - rowW / 2;

  drawLogo(ctx, logoImg, rowX, pad + 26, logoSize, true);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Cafe All-in-One', rowX + logoSize + 14, pad + 26 + logoSize / 2);

  // Table number
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 58px ${FONT_STACK}`;
  ctx.fillText(
    fitText(ctx, `MEJA ${table.number}`, W - 96),
    centerX,
    pad + 94,
  );

  // Area & Meeting Badge
  const metaText = table.isMeetingRoom
    ? `${table.area || 'Indoor'} · ${table.capacity} Kursi · Ruang Rapat`
    : `${table.area || 'Indoor'} · ${table.capacity} Kursi`;
  ctx.fillStyle = '#d4d4d8';
  ctx.font = `600 18px ${FONT_STACK}`;
  ctx.fillText(fitText(ctx, metaText, W - 96), centerX, pad + 168);

  // Middle QR Code section
  const qrSize = 370;
  const qrX = centerX - qrSize / 2;
  const qrY = 278;
  drawQrPanel(ctx, qrImg, qrX, qrY, qrSize, 20, 28);

  drawBadgePill(
    ctx,
    'SCAN UNTUK MULAI PESAN',
    centerX,
    qrY + qrSize + 22,
    '#09090b',
    '#ffffff',
    undefined,
    14,
    36,
  );

  // Tutorial section panel
  const tx = 44;
  const ty = 730;
  const tw = W - tx * 2;
  const th = 318;
  drawRoundedRect(ctx, tx, ty, tw, th, 24);
  ctx.fillStyle = '#fafafa';
  ctx.fill();
  ctx.strokeStyle = '#e4e4e7';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#09090b';
  ctx.font = `800 22px ${FONT_STACK}`;
  ctx.fillText('Cara Pesan', tx + 28, ty + 22);

  ctx.fillStyle = '#71717a';
  ctx.font = `600 13px ${FONT_STACK}`;
  ctx.textAlign = 'right';
  ctx.fillText('4 LANGKAH MUDAH', tx + tw - 28, ty + 28);
  ctx.textAlign = 'left';

  drawRoundedRect(ctx, tx + 28, ty + 56, tw - 56, 1.5, 1);
  ctx.fillStyle = '#e4e4e7';
  ctx.fill();

  let sy = ty + 74;
  const stepGap = 59;
  QR_TUTORIAL_STEPS.forEach((step) => {
    const cSize = 34;
    drawRoundedRect(ctx, tx + 28, sy + 2, cSize, cSize, 10);
    ctx.fillStyle = '#09090b';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 16px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(step.number, tx + 28 + cSize / 2, sy + 2 + cSize / 2 + 1);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#09090b';
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.fillText(step.title, tx + 78, sy - 1);

    ctx.fillStyle = '#52525b';
    ctx.font = `500 14px ${FONT_STACK}`;
    ctx.fillText(fitText(ctx, step.descPortrait, tw - 106), tx + 78, sy + 22);

    sy += stepGap;
  });

  // Footer text
  const host = extractHost(url);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#52525b';
  ctx.font = `600 14px ${FONT_STACK}`;
  const footerLine = host
    ? `Tanpa install aplikasi · Tanpa login · ${host}`
    : 'Tanpa install aplikasi · Tanpa login';
  ctx.fillText(fitText(ctx, footerLine, W - 80), centerX, H - 40);

  return canvas.toDataURL('image/png');
}

export async function generateQrCardDataUrl(
  table: CafeTable,
  customerUrl: string,
  layout: QrCardLayout,
): Promise<string> {
  const qrSize = layout === 'plain' ? 600 : 640;
  const qrDataUrl = await QRCode.toDataURL(customerUrl, {
    width: qrSize,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#09090b', light: '#ffffff' },
  });

  if (layout === 'plain') {
    return qrDataUrl;
  }

  const logoImg = await loadImage('/icon.png');
  if (layout === 'portrait') {
    return renderPortraitCard(table, customerUrl, qrDataUrl, logoImg);
  }
  return renderLandscapeCard(table, customerUrl, qrDataUrl, logoImg);
}
