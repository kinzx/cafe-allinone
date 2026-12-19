<p align="center">
  <img src="./assets/icon.jpeg" alt="Cafe All-in-One Logo" width="160" />
</p>

<h1 align="center">Cafe All-in-One</h1>

<p align="center">
  <strong>Platform Operasional Cafe Terintegrasi</strong> — QR Order, Android POS (Offline-First), Web Dashboard, Manajemen Stok &amp; Resep, Jadwal Shift, dan Laporan Real-Time.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0--mvp-blue.svg" alt="Version" />
  <img src="https://img.shields.io/badge/backend-NestJS%2010-E0234E?logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/database-PostgreSQL%2015%2B-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/cache-Redis%207-DC382D?logo=redis&logoColor=white" alt="Redis" />
  <img src="https://img.shields.io/badge/license-Proprietary%20(All%20Rights%20Reserved)-red.svg" alt="License" />
</p>

---

## Ringkasan Produk

**Cafe All-in-One** dirancang khusus untuk operasional cafe skala 22 meja dan 7+ karyawan agar seluruh alur bisnis berjalan cepat, akurat, dan tetap beroperasi meskipun koneksi internet terputus:

- **Order < 2 Menit** melalui scan QR meja tanpa perlu install aplikasi.
- **Selisih Kas < 1% Omzet** dengan alur buka/tutup kasir terstruktur dan audit log.
- **Stok Terkontrol** melalui pemotongan otomatis berbasis resep dan alert stok minimum.
- **Laporan Real-Time** untuk Owner dan Manager langsung dari browser.

---

## Arsitektur Sistem

```mermaid
flowchart LR
  Customer["Web Customer (QR Order)"] -->|HTTPS / REST| Nginx["Nginx Reverse Proxy"]
  Dashboard["Web Dashboard (Owner/Manager)"] -->|HTTPS / REST + WS| Nginx
  POS["Android POS (Kasir & Barista)"] -->|REST + Socket.io / Offline Sync| Nginx

  Nginx --> API["Backend API (NestJS)"]
  API --> PG[("PostgreSQL")]
  API --> Redis[("Redis")]
  API --> Midtrans["Midtrans (QRIS)"]
  API --> Storage["Object Storage (S3 / R2)"]
```

---

## Fitur Utama (MVP)

| Modul | Deskripsi |
|---|---|
| **Auth & RBAC** | Login karyawan berbasis nomor HP + PIN (bcrypt) dan JWT (`owner`, `manager`, `kasir`, `barista`) |
| **Manajemen Meja & QR** | 22 meja (Indoor/Outdoor), status meja real-time, dan regenerasi token QR unik per meja |
| **Menu & Kategori** | Pengelolaan kategori, harga, deskripsi, foto menu, dan status aktif |
| **Customer QR Order** | Scan QR meja → lihat menu → checkout → bayar QRIS online atau di kasir → pantau status |
| **POS & Antrian Barista** | Input order manual kasir, konfirmasi bayar QR, antrian barista (`diproses` → `siap` → `selesai`), cetak thermal |
| **Stok & Resep** | Bahan baku, resep per menu, mutasi stok otomatis, waste/opname, dan alert stok minimum |
| **Shift & Absensi** | Jadwal shift pagi/malam (slot 1–2), clock-in/clock-out, rekap terlambat & lembur |
| **Kasir & Laporan** | Buka/tutup kasir, hitung selisih kas otomatis, laporan omzet harian & per shift |
| **Offline Mode & Sync** | POS tetap berjalan tanpa internet dan sinkronisasi idempoten via `/v1/sync/batch` |

---

## Tech Stack

- **Backend API**: Node.js 20+, TypeScript (strict), NestJS 10, Passport JWT, `bcryptjs`, `class-validator`
- **Database & Cache**: PostgreSQL (`pg`), Redis, Socket.io
- **Frontend Web**: Next.js / React (`web-customer/`, `web-dashboard/`)
- **Mobile POS**: Android (`android-pos/`, offline SQLite + thermal printer)
- **Infrastruktur**: Docker Compose, Nginx, GitHub Actions CI/CD, daily backup script (`infra/`)

---

## Struktur Repositori

```text
cafe-allinone/
├── assets/               # Aset visual & icon proyek
├── backend-api/          # NestJS REST API, migrations (001–010), unit tests
├── web-customer/         # Konfigurasi & dokumentasi Web Customer (QR Order)
├── web-dashboard/        # Konfigurasi & dokumentasi Web Dashboard (Owner/Manager)
├── android-pos/          # Konfigurasi & dokumentasi Android POS (Kasir/Barista)
├── shared/               # Dokumentasi shared types & validators
├── docs/                 # PRD, OpenAPI spec, Wireframe, SOP, Issue List, Checklist
├── infra/                # Docker Compose, Nginx config, backup script
└── .github/              # Issue templates & workflow CI/CD
```

---

## Quick Start (Backend API)

### Prasyarat
- Node.js 20+ & npm
- PostgreSQL 15+

### Langkah Menjalankan

```powershell
cd backend-api
npm install
Copy-Item .env.example .env
```

Sesuaikan `DATABASE_URL` dan `JWT_SECRET` di `backend-api/.env`, lalu jalankan migrasi, seed data awal, dan server:

```powershell
npm run migrate
npm run seed
npm run start:dev
```

API berjalan di `http://localhost:3000/v1` (lihat kontrak lengkap di [`docs/openapi.yaml`](./docs/openapi.yaml)).

### Verifikasi

```powershell
npm run build
npm run lint
npm test
```

---

## Roadmap & Progress

Pantau detail modul yang sudah selesai dan yang sedang dikerjakan di [`docs/checklist.md`](./docs/checklist.md) serta rincian backlog di [`docs/issues-mvp.md`](./docs/issues-mvp.md).

- **Fase 1 — Fondasi Backend**: Auth (PIN + JWT), Users, Tables/QR, Menus, Database Migrations & Seed *(Selesai)*
- **Fase 2 — Transaksi & Real-Time**: Orders, Midtrans QRIS, Barista Queue, Socket.io, Stock Auto-Deduct
- **Fase 3 — Operasional & Sync**: Cash Sessions, Shifts, Attendance, Reports, Offline Sync
- **Fase 4 — Aplikasi Klien & Go-Live**: Web Customer, Web Dashboard, Android POS, UAT, Production Deploy

---

## Lisensi & Hak Cipta

**PROPRIETARY — ALL RIGHTS RESERVED.**

Seluruh kode sumber, skema database, dokumentasi, desain, dan aset di dalam repositori ini adalah milik eksklusif pemilik proyek (`kinzx`).

- **Dilarang keras** menyalin, memodifikasi, menggabungkan, mempublikasikan, mendistribusikan, mensublisensikan, atau menggunakan bagian mana pun dari proyek ini tanpa izin tertulis dari pemilik.
- Repositori ini bersifat tertutup (**Private**) dan tidak menerima kontribusi maupun perubahan dari pihak luar yang tidak berwenang.
