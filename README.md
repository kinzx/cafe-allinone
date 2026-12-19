<p align="center">
  <img src="./assets/icon.jpeg" alt="Cafe All-in-One Icon" width="160" />
</p>

<h1 align="center">Cafe All-in-One</h1>

<p align="center">
  Sistem operasional cafe terintegrasi (22 meja &amp; 7 karyawan) untuk mempercepat order, menjaga akurasi kas &amp; stok, mengelola jadwal shift, dan memantau laporan secara real-time.
</p>

---

## Tentang Proyek

**Cafe All-in-One** menggabungkan seluruh alur operasional cafe dalam satu ekosistem aplikasi:

- **Web Customer (QR Order)** — Customer scan QR meja, melihat menu, memesan, membayar (QRIS online atau bayar di kasir), dan memantau status order tanpa perlu install aplikasi.
- **Android POS (Kasir & Barista)** — Input order manual, konfirmasi pembayaran QR, antrian barista (`diproses` → `siap` → `selesai`), cetak struk thermal, tutup kasir, serta mode offline + sinkronisasi otomatis.
- **Web Dashboard (Owner & Manager)** — Manajemen menu & resep, stok bahan baku + alert stok minimum, jadwal shift pagi/malam, absensi karyawan, dan laporan omzet harian/per shift.
- **Backend API (`backend-api/`)** — Layanan REST + WebSocket berbasis NestJS dan PostgreSQL yang menjadi pusat data, autentikasi PIN + JWT, manajemen meja/QR, menu, dan sinkronisasi.

## Struktur Direktori

| Folder | Deskripsi |
|---|---|
| `backend-api/` | REST API (NestJS + PostgreSQL) & SQL migrations |
| `web-customer/` | Konfigurasi & dokumentasi aplikasi Web Customer QR Order |
| `web-dashboard/` | Konfigurasi & dokumentasi Web Dashboard Owner/Manager |
| `android-pos/` | Konfigurasi & dokumentasi aplikasi Android POS (Kasir & Barista) |
| `shared/` | Dokumentasi shared types & validators |
| `docs/` | PRD, OpenAPI spec (`openapi.yaml`), wireframe, SOP, dan issue list MVP |
| `infra/` | Konfigurasi Docker Compose, Nginx, dan script backup |

## Lisensi & Hak Cipta

**All Rights Reserved — Proprietary.**

Proyek ini adalah hak milik penuh pemilik repositori (`kinzx`). **Dilarang keras mengubah, memodifikasi, menyalin, mendistribusikan ulang, atau menggunakan kode maupun aset dalam repositori ini oleh pihak lain** tanpa izin tertulis dari pemilik proyek.
