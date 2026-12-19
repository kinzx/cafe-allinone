# 7. Issue List MVP (GitHub Issues)

Format: `[Module] Judul — estimasi`

## 7.1 Fondasi (Minggu 1–2)

| # | Issue | Label | Est |
|---|---|---|---|
| 1 | Setup repo + organisasi GitHub | setup | 2h |
| 2 | Setup backend: NestJS + PostgreSQL + Redis | backend | 4h |
| 3 | Setup migration & seed awal | backend | 3h |
| 4 | Auth: login PIN + JWT + role guard | backend | 6h |
| 5 | CRUD users (7 karyawan) | backend | 4h |
| 6 | CRUD menu & kategori | backend | 5h |
| 7 | CRUD meja (22) + generate QR token | backend | 4h |
| 8 | Halaman login web dashboard | frontend | 3h |
| 9 | Halaman login Android | android | 4h |
| 10 | Setup Next.js web customer | frontend | 3h |
| 11 | Setup React dashboard | frontend | 3h |
| 12 | Setup Android project + Room | android | 5h |

## 7.2 Order & Pembayaran (Minggu 3–4)

| # | Issue | Label | Est |
|---|---|---|---|
| 13 | API menu publik via token meja | backend | 4h |
| 14 | Web customer: halaman menu | frontend | 6h |
| 15 | Web customer: cart & checkout | frontend | 6h |
| 16 | API create order QR | backend | 5h |
| 17 | Integrasi Midtrans QRIS | backend | 8h |
| 18 | Web customer: bayar QRIS | frontend | 5h |
| 19 | Web customer: status order realtime | frontend | 5h |
| 20 | WebSocket: order.created & status.changed | backend | 4h |
| 21 | Android kasir: POS manual | android | 8h |
| 22 | Android kasir: assign meja | android | 4h |
| 23 | Android kasir: pembayaran tertunda | android | 6h |
| 24 | Android barista: antrian order | android | 6h |
| 25 | Android barista: update status | android | 4h |
| 26 | Timeout order belum bayar (15 menit) | backend | 3h |
| 27 | Printer thermal: cetak struk | android | 6h |

## 7.3 Stok & Shift (Minggu 5)

| # | Issue | Label | Est |
|---|---|---|---|
| 28 | CRUD bahan baku + stok awal | backend | 4h |
| 29 | CRUD resep (BOM) | backend | 4h |
| 30 | Stok berkurang otomatis saat order | backend | 5h |
| 31 | Alert stok minimum | backend | 3h |
| 32 | Catat waste & stok opname | backend | 4h |
| 33 | Dashboard: halaman stok | frontend | 6h |
| 34 | CRUD shift (pagi/malam slot 1–2) | backend | 5h |
| 35 | Assign karyawan ke shift | backend | 4h |
| 36 | Dashboard: kalender jadwal bulanan | frontend | 8h |
| 37 | Absensi clock-in/out | backend+android | 6h |
| 38 | Pengingat shift H-1 & 2 jam | backend | 4h |

## 7.4 Offline & Printer (Minggu 6)

| # | Issue | Label | Est |
|---|---|---|---|
| 39 | Room DB: skema lokal Android | android | 6h |
| 40 | Sync queue + idempotency key | android+backend | 8h |
| 41 | Heartbeat koneksi + auto sync | android | 4h |
| 42 | Banner mode offline | android | 2h |
| 43 | Fallback order manual saat offline | android | 3h |
| 44 | Printer Bluetooth ESC/POS | android | 6h |
| 45 | Printer cadangan portable | android | 2h |

## 7.5 Laporan & Keuangan (Minggu 7)

| # | Issue | Label | Est |
|---|---|---|---|
| 46 | Buka/tutup kasir + selisih | backend | 5h |
| 47 | Android: tutup kasir | android | 4h |
| 48 | Laporan omzet harian | backend | 5h |
| 49 | Laporan per shift | backend | 4h |
| 50 | Laporan menu terlaris | backend | 3h |
| 51 | Dashboard: halaman laporan | frontend | 8h |
| 52 | Export Excel/PDF | backend | 5h |
| 53 | Audit log | backend | 4h |

## 7.6 Testing & Deploy (Minggu 8)

| # | Issue | Label | Est |
|---|---|---|---|
| 54 | Test QR order 3–5 HP | qa | 4h |
| 55 | Test QRIS end-to-end | qa | 3h |
| 56 | Test printer thermal | qa | 2h |
| 57 | Test offline → online sync | qa | 4h |
| 58 | Test tutup kasir & selisih | qa | 2h |
| 59 | Test 22 meja & 7 karyawan bersamaan | qa | 3h |
| 60 | UAT 1 hari penuh | qa | 8h |
| 61 | Deploy backend + web + domain | devops | 4h |
| 62 | Build APK release + distribusi | android | 3h |
| 63 | Training karyawan | ops | 4h |
| 64 | Soft launch + paralel manual | ops | 16h |

**Total estimasi:** ± 300 jam (~ 8 minggu untuk 1–2 developer)
