# PRD — Cafe All-in-One

## 1. Informasi Dokumen

| Item | Detail |
|---|---|
| Nama Produk | Cafe All-in-One |
| Versi | 1.1 (Updated — Pivot Android → Barista App) |
| Status | Active |
| Pemilik | Owner Cafe |
| Tanggal | 2026-12-21 |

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
| Kasir | Web POS cepat di laptop/tablet, terima order QR, cetak struk 58mm, tutup kasir |
| Barista | App Android pribadi: lihat & isi preferensi jadwal shift, pengingat shift otomatis, absensi, antrian order bar, checklist & catat stok habis |
| Customer | Scan QR, pesan, bayar, lihat status tanpa install |

## 5. Ruang Lingkup MVP

### In Scope
- **Web Customer (`web-customer/`)**: QR order per meja (bayar dulu → antrian, QRIS Midtrans atau bayar di kasir)
- **Web Dashboard & Web POS (`web-dashboard/`)**: dipakai Owner, Manager, dan **Kasir** (POS manual, konfirmasi bayar QR, sesi kasir & tutup kasir, cetak struk 58mm, manajemen menu/meja/QR/stok/resep/shift/laporan/audit/karyawan)
- **Android Barista App (`android-pos/`)**: aplikasi mobile khusus **Barista / Staf** per akun:
  - Beranda Barista (shift hari ini, countdown shift berikutnya, quick Clock-In/Out, ringkasan antrian)
  - Antrian Order Barista real-time (`DIPROSES` → `SIAP` → `SELESAI`) dengan notifikasi suara/getar & catatan item
  - Jadwal Shift Pribadi per akun + isi ketersediaan/preferensi jadwal (submit request shift)
  - Pengingat Shift otomatis di HP (notifikasi lokal/push H-1 & 2 jam sebelum shift)
  - Absensi Clock-In / Clock-Out per shift
  - Bar & SOP: catat stok habis/waste, lihat resep cepat, checklist buka/tutup bar, catatan handover
- Manajemen menu, meja (dinamis, flag ruang rapat), QR
- Stok bahan + resep + alert minimum
- Jadwal shift pagi/malam (slot 1–2) & persetujuan jadwal oleh Manager/Owner
- Laporan omzet harian & per shift + export Excel/PDF/CSV
- Audit log

### Note tentang Perubahan Arah `android-pos/`
Sebelumnya `android-pos/` dirancang sebagai aplikasi Kasir + Barista (POS manual, QR Kasir, Sesi Kasir, Printer Thermal Bluetooth, Mode Offline Room). Karena operasional kasir kini sudah berjalan utama di **Web Dashboard & Web POS (`web-dashboard/`)**, `android-pos/` **difokuskan ulang menjadi aplikasi mobile khusus Barista** (fitur POS Kasir tidak lagi menjadi fokus utama di mobile agar tampilan sederhana dan tidak membingungkan).

### Out of Scope (Fase 2+)
- Loyalty/member + Google login
- Multi-outlet
- Payroll
- Kitchen display system (KDS) khusus layar besar
- Prediksi stok AI
- Supplier portal
- Notifikasi WhatsApp customer
- Tukar shift (swap request) antar barista dengan approval Manager (kandidat Fase 1.5)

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

### Barista (Mobile App — Per Akun)
- Sebagai barista, saya login dengan akun saya sendiri dan melihat **menu khusus barista** (bukan menu kasir).
- Sebagai barista, saya melihat **jadwal shift pribadi** saya di bulan berjalan.
- Sebagai barista, saya bisa **mengisi ketersediaan / mengajukan preferensi jadwal shift** sesuai waktu luang saya untuk ditinjau Manager/Owner.
- Sebagai barista, saya menerima **pengingat otomatis di HP** (H-1 dan 2 jam sebelum shift) agar tidak lupa jadwal.
- Sebagai barista, saya **clock-in/out**, mengisi checklist buka/tutup bar, dan menulis catatan handover shift.
- Sebagai barista, saya melihat **antrian order** yang sudah dibayar beserta catatan customer dan mengupdate status: `DIPROSES` → `SIAP` → `SELESAI`.
- Sebagai barista, saya bisa **melihat takaran resep** minuman dan **mencatat stok habis / waste** langsung dari bar.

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
| F-07 | Web POS manual + assign meja (di `web-dashboard/`) | P0 |
| F-08 | Stok bahan + resep + alert | P0 |
| F-09 | Jadwal shift pagi/malam slot 1–2 (kelola di web, lihat/request pribadi di mobile) | P0 |
| F-10 | Absensi clock-in/out | P0 |
| F-11 | Pengingat shift H-1 & 2 jam (notifikasi lokal/push di mobile per akun) | P0 |
| F-12 | Tutup kasir & selisih kas (di `web-dashboard/`) | P0 |
| F-13 | Laporan omzet harian & per shift | P0 |
| F-14 | Printer thermal (struk 58mm via web print / RawBT) | P0 |
| F-15 | Mode offline + sync (opsional untuk fallback kasir) | P2 |
| F-16 | Export laporan (Excel / PDF / CSV) | P1 |
| F-17 | Audit log | P1 |
| F-18 | Isi ketersediaan / preferensi jadwal per akun barista di mobile | P0 |
| F-19 | Checklist buka/tutup bar, catatan handover, & lihat resep cepat di mobile | P1 |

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

### Shift (Kolaborasi Web Manager & Mobile Barista)
1. Barista mengisi **ketersediaan / preferensi shift** per akun di app mobile.
2. Manager/Owner membuat jadwal bulanan (pagi/malam, slot 1–2) di Web Dashboard dengan melihat ketersediaan staf.
3. Jadwal dipublish → muncul otomatis di tab **Jadwal** masing-masing akun barista.
4. App mobile menjadwalkan **pengingat lokal H-1 & 2 jam sebelum shift**.
5. Barista clock-in → kerja & checklist bar → handover → clock-out.
6. Rekap jam kerja & lembur tersedia di Web Dashboard.

### Tutup Kasir
1. Kasir buka shift (kas awal)
2. Transaksi berjalan
3. Tutup shift → input kas akhir
4. Sistem hitung expected vs actual → selisih
5. Laporan shift tersimpan

## 10. Kriteria Penerimaan MVP

- [x] Customer bisa order via QR dan bayar (Midtrans QRIS / kasir)
- [x] Order masuk antrian barista setelah dibayar
- [x] Kasir bisa Web POS manual + assign meja + cetak struk 58mm
- [x] Stok berkurang otomatis dari resep & alert stok minimum muncul
- [x] Jadwal shift bulanan bisa dibuat di web
- [ ] Barista bisa melihat & mengisi ketersediaan jadwal pribadi per akun di Android
- [ ] Pengingat shift H-1 & 2 jam muncul sebagai notifikasi di HP barista
- [x] Tutup kasir menghasilkan selisih kas
- [x] Laporan omzet harian & export tersedia
- [ ] Checklist buka/tutup bar & resep cepat tersedia di Android Barista
- [ ] UAT lapangan: meja, kasir web, dan barista mobile berjalan bersamaan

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
