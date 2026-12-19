# PRD — Cafe All-in-One

## 1. Informasi Dokumen

| Item | Detail |
|---|---|
| Nama Produk | Cafe All-in-One |
| Versi | 1.0 (MVP) |
| Status | Final |
| Pemilik | Owner Cafe |
| Tanggal | 2024-12-01 |

## 2. Latar Belakang

Cafe memiliki 22 meja dan 7 karyawan. Operasional saat ini (kasir, stok, jadwal, laporan) masih manual dan terpisah. Dibutuhkan satu aplikasi terintegrasi yang mempercepat order, mengurangi human error, mengotomatiskan jadwal, dan memberikan laporan real-time, serta tetap berjalan saat listrik/internet mati.

## 3. Tujuan Produk

| Tujuan | Metrik |
|---|---|
| Percepat order | Waktu order < 2 menit |
| Kurangi selisih kas | Selisih kas < 1% omzet |
| Kurangi stok habis mendadak | Alert stok minimum aktif |
| Jadwal shift rapi | 100% shift terisi |
| Laporan real-time | Omzet harian < 1 menit setelah tutup kasir |

## 4. Target Pengguna

| Persona | Kebutuhan |
|---|---|
| Owner | Lihat semua laporan, omzet, stok, jadwal dari HP/laptop |
| Manager | Atur jadwal, stok, approve, laporan |
| Kasir | POS cepat, terima order QR, tutup kasir |
| Barista | Lihat antrian order, update status, checklist, absensi |
| Customer | Scan QR, pesan, bayar, lihat status tanpa install |

## 5. Ruang Lingkup MVP

### In Scope
- Web customer QR order (bayar dulu → antrian)
- Android POS kasir/barista (offline-capable)
- Web dashboard owner/manager
- Manajemen menu, meja (22), QR
- Stok bahan + resep + alert
- Jadwal shift pagi/malam (slot 1–2)
- Absensi & pengingat shift
- Laporan omzet harian & per shift
- Tutup kasir & selisih kas
- Printer thermal
- Mode offline + sync

### Out of Scope (Fase 2+)
- Loyalty/member + Google login
- Multi-outlet
- Payroll
- Kitchen display system
- Prediksi stok AI
- Supplier portal
- Notifikasi WhatsApp customer

## 6. User Stories

### Customer
- Sebagai customer, saya scan QR meja → lihat menu → pesan → bayar → lihat status tanpa install app.
- Sebagai customer, saya bisa bayar QRIS online atau bayar di kasir.
- Sebagai customer, saya lihat status order real-time.

### Kasir
- Sebagai kasir, saya buka shift dengan input kas awal.
- Sebagai kasir, saya terima order QR dan konfirmasi pembayaran.
- Sebagai kasir, saya input order manual untuk customer yang sebut nomor meja.
- Sebagai kasir, saya tutup shift dan lihat selisih kas.

### Barista
- Sebagai barista, saya lihat antrian order yang sudah dibayar.
- Sebagai barista, saya update status: diproses → siap → selesai.
- Sebagai barista, saya clock-in/out dan lihat jadwal saya.

### Manager
- Sebagai manager, saya buat jadwal shift bulanan dengan slot 1–2 orang.
- Sebagai manager, saya atur menu, harga, resep.
- Sebagai manager, saya lihat stok kritis dan catat barang masuk.

### Owner
- Sebagai owner, saya lihat omzet harian, menu terlaris, selisih kas.
- Sebagai owner, saya export laporan Excel/PDF.

## 7. Kebutuhan Fungsional

| ID | Fitur | Prioritas |
|---|---|---|
| F-01 | Login & role (owner/manager/kasir/barista) | P0 |
| F-02 | Manajemen menu & kategori | P0 |
| F-03 | Manajemen 22 meja + QR token | P0 |
| F-04 | Web customer: menu, cart, checkout | P0 |
| F-05 | Pembayaran QRIS online + bayar di kasir | P0 |
| F-06 | Antrian barista + update status | P0 |
| F-07 | POS manual + assign meja | P0 |
| F-08 | Stok bahan + resep + alert | P0 |
| F-09 | Jadwal shift pagi/malam slot 1–2 | P0 |
| F-10 | Absensi clock-in/out | P0 |
| F-11 | Pengingat shift H-1 & 2 jam | P1 |
| F-12 | Tutup kasir & selisih kas | P0 |
| F-13 | Laporan omzet harian & per shift | P0 |
| F-14 | Printer thermal | P0 |
| F-15 | Mode offline + sync | P0 |
| F-16 | Export laporan | P1 |
| F-17 | Audit log | P1 |

## 8. Kebutuhan Non-Fungsional

| Kategori | Target |
|---|---|
| Performa | API response < 500ms (p95) |
| Ketersediaan | 99% (jam operasional) |
| Offline | POS tetap jalan tanpa internet |
| Keamanan | HTTPS, PIN hash, RBAC, rate limit |
| Skalabilitas | 22 meja, 7 karyawan, 100 order/jam |
| Kompatibilitas | Android 8+, browser modern |
| Backup | Harian, retensi 30 hari |
| Bahasa | Indonesia |

## 9. Alur Utama

### Order QR
1. Customer scan QR → web menu
2. Pilih item → cart → checkout → isi nama
3. Bayar QRIS online atau bayar di kasir
4. Status `DIBAYAR` → masuk antrian barista
5. Barista: `DIPROSES` → `SIAP` → `SELESAI`
6. Customer lihat status di web

### Shift
1. Manager buat jadwal bulanan (pagi/malam, slot 1–2)
2. Assign karyawan
3. Pengingat H-1 & 2 jam sebelum
4. Karyawan clock-in → kerja → clock-out
5. Rekap jam kerja & lembur

### Tutup Kasir
1. Kasir buka shift (kas awal)
2. Transaksi berjalan
3. Tutup shift → input kas akhir
4. Sistem hitung expected vs actual → selisih
5. Laporan shift tersimpan

## 10. Kriteria Penerimaan MVP

- [ ] Customer bisa order via QR dan bayar
- [ ] Order masuk antrian barista setelah dibayar
- [ ] Kasir bisa POS manual + assign meja
- [ ] Stok berkurang otomatis dari resep
- [ ] Alert stok minimum muncul
- [ ] Jadwal shift bulanan bisa dibuat
- [ ] Pengingat shift terkirim
- [ ] Tutup kasir menghasilkan selisih kas
- [ ] Laporan omzet harian tersedia
- [ ] Printer thermal cetak struk
- [ ] Mode offline jalan & sync saat online
- [ ] 22 meja & 7 karyawan bisa aktif bersamaan

## 11. Risiko & Mitigasi

| Risiko | Mitigasi |
|---|---|
| Internet mati | Mode offline + fallback manual |
| Listrik mati | UPS + printer portable + tablet baterai |
| Order palsu QR | Bayar dulu baru antrian + timeout 15 menit |
| Selisih kas | Tutup kasir wajib + audit log |
| Stok tidak akurat | Resep + stok opname berkala |
| Karyawan resistensi | Training + champion internal |

## 12. Timeline

| Fase | Durasi | Output |
|---|---|---|
| Persiapan | 2 minggu | Data, hardware, akun |
| Development MVP | 8 minggu | Fitur P0 |
| UAT | 1 minggu | Feedback & bug fix |
| Go-live | 1 minggu | Soft launch + paralel |
