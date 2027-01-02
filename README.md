<div align="center">

  <img src="./assets/icon.jpeg" alt="Cafe All-in-One Icon" width="140" />

# ☕ Cafe All-in-One

  **Integrated Cafe Operations System**  
  *POS · QR Order · Inventory · Shift Management · Real-time Reporting*

  <br />

  [![Status](https://img.shields.io/badge/status-active--development-blue.svg)](#%EF%B8%8F-roadmap)
  [![Version](https://img.shields.io/badge/version-1.0.0--mvp-orange.svg)](#%EF%B8%8F-roadmap)
  [![License](https://img.shields.io/badge/license-Proprietary-red.svg)](#-license--copyright)
  [![Platform](https://img.shields.io/badge/platform-Web%20%7C%20Android%20%7C%20API-informational.svg)](#%EF%B8%8F-arsitektur-sistem)
  [![Database](https://img.shields.io/badge/database-PostgreSQL-336791?logo=postgresql&logoColor=white)](#-tech-stack)
  [![Backend](https://img.shields.io/badge/backend-NestJS-E0234E?logo=nestjs&logoColor=white)](#-tech-stack)

  <br />

  Sistem operasional cafe terintegrasi untuk mempercepat order, menjaga akurasi kas & stok, mengelola jadwal shift, dan memantau laporan secara real-time.

  <br /><br />

  <img src="./assets/multi-device-preview.webp" alt="Cafe All-in-One Multi-Device Preview" width="760" />

</div>

---

## 📖 Tentang Proyek

**Cafe All-in-One** menyatukan seluruh alur operasional cafe dalam satu ekosistem aplikasi yang saling terhubung. Dibangun untuk operasional nyata: tetap berjalan saat internet mati, mendukung QR order tanpa install aplikasi, dan memberikan visibilitas penuh kepada owner.

### Masalah yang Diselesaikan

| Masalah | Solusi |
|---|---|
| Order lambat & antrian panjang | QR order per meja + POS cepat |
| Selisih kas & human error | Tutup kasir otomatis + audit log |
| Stok habis mendadak | Resep otomatis + alert stok minimum |
| Jadwal shift berantakan | Kalender shift + pengingat otomatis |
| Laporan tidak real-time | Dashboard omzet harian & per shift |
| Internet/listrik mati | Mode offline + sync queue + fallback manual |

---

## 🏗️ Arsitektur Sistem

```mermaid
flowchart TB
    subgraph Customer["👤 Customer"]
        QR[Scan QR Meja] --> WC[Web Customer]
    end

    subgraph Internal["🏪 Internal Cafe"]
        POS[Android POS<br/>Kasir & Barista]
        DASH[Web Dashboard<br/>Owner & Manager]
    end

    subgraph Backend["⚙️ Backend"]
        API[REST API + WebSocket]
        DB[(PostgreSQL)]
        REDIS[(Redis)]
        S3[(Object Storage)]
    end

    subgraph External["🔌 External"]
        PG[Payment Gateway<br/>QRIS]
        PRN[Thermal Printer]
        WA[WhatsApp API]
    end

    WC -->|HTTPS| API
    POS -->|HTTPS / WS| API
    DASH -->|HTTPS| API
    API --> DB
    API --> REDIS
    API --> S3
    API --> PG
    API --> WA
    POS -->|Bluetooth / USB| PRN
```

---

## ✨ Fitur Utama

### 🧾 Web Customer (QR Order)
- Scan QR meja → menu → cart → checkout
- Tanpa install aplikasi, tanpa login (cukup nama panggilan)
- Pembayaran **QRIS online** atau **bayar di kasir**
- Status order real-time (auto-refresh)
- Timeout otomatis untuk order belum bayar

### 📱 Android POS (Kasir & Barista)
- POS manual + assign meja (dinamis / takeaway)
- Layar pembayaran tertunda untuk order QR
- Antrian barista: `antrian → diproses → siap → selesai`
- Cetak struk thermal (Bluetooth ESC/POS 58mm)
- Buka / tutup shift + selisih kas
- **Mode offline** (Room SQLite + WorkManager) + sinkronisasi otomatis

### 📊 Web Dashboard & Web POS (Owner, Manager, Kasir & Barista)
- **Web POS Kasir** (order manual, hitung kembalian, cetak struk thermal 58mm)
- Antrian barista live + konfirmasi pembayaran QR di kasir (badge & suara notifikasi)
- Manajemen menu, kategori, harga, dan resep auto-deduct
- **Manajemen Meja & QR Code** (tambah/hapus meja, atur status **bisa untuk rapat**, cetak/unduh PNG QR)
- Manajemen karyawan & role
- Kalender jadwal shift pagi/malam (slot 1–4) & absensi clock-in/clock-out
- Stok bahan baku, mutasi (masuk/waste/opname) + alert stok minimum
- Sesi kasir (buka/tutup shift & selisih kas) + pencatatan pengeluaran
- Laporan omzet harian, top 5 menu & export CSV

### 🔐 Backend API
- REST + WebSocket (NestJS + PostgreSQL)
- Autentikasi PIN + JWT + Role-Based Access Control
- Manajemen meja & QR token
- State machine order
- Sync queue untuk mode offline
- Payment gateway integration (QRIS)

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | NestJS, Node.js 20, TypeScript |
| **Database** | PostgreSQL 15 |
| **Cache** | Redis 7 |
| **Realtime** | Socket.io / WebSocket |
| **Web Customer** | Next.js 14, Tailwind CSS (PWA) |
| **Web Dashboard** | React + Vite, Tailwind CSS |
| **Android POS** | Kotlin, Jetpack Compose, Room, Retrofit |
| **Printer** | ESC/POS (Bluetooth / USB) |
| **Payment** | Midtrans / Xendit (QRIS) |
| **Storage** | S3 / Cloudflare R2 |
| **Infra** | Docker, Nginx, Let's Encrypt |
| **CI/CD** | GitHub Actions |

---

## 📂 Struktur Direktori

```text
cafe-allinone/
├── assets/               # Icon & aset visual proyek
├── backend-api/          # REST API (NestJS + PostgreSQL) & SQL migrations
├── web-customer/         # Web Customer QR Order (Next.js)
├── web-dashboard/        # Web Dashboard Owner/Manager (React)
├── android-pos/          # Android POS Kasir & Barista (Kotlin)
├── shared/               # Shared types, validators, constants
├── docs/                 # PRD, OpenAPI, wireframe, SOP, issue list MVP, checklist
├── infra/                # Docker Compose, Nginx, backup script
└── .github/              # Issue templates, workflows
```

---

## 🚀 Quick Start

### Prasyarat
- Node.js 20+
- Docker & Docker Compose
- PostgreSQL 15+ (lokal atau via Docker)
- Android Studio (untuk Android POS)

### 1. Clone Repository
```bash
git clone https://github.com/kinzx/cafe-allinone.git
cd cafe-allinone
```

### 2. Jalankan Database & Redis
```bash
cd infra
docker compose up -d postgres redis
```

### 3. Setup Backend
```bash
cd ../backend-api
cp .env.example .env
npm install
npm run migrate
# (Opsional) jika ingin mengisi data demo contoh:
# npm run seed
npm run start:dev
```

Backend berjalan di `http://localhost:3000`.

### 4. Verifikasi
```bash
curl http://localhost:3000/v1/health
```

```json
{
  "status": "ok",
  "db": "connected",
  "redis": "connected"
}
```

### 5. Jalankan Web Customer
```bash
cd ../web-customer
cp .env.example .env.local
npm install
npm run dev
```

Buka `http://localhost:3001/m/{token-meja}`.

### 6. Jalankan Web Dashboard
```bash
cd ../web-dashboard
cp .env.example .env
npm install
npm run dev
```

Buka `http://localhost:3002`.

### 7. Jalankan Android POS
```bash
cd ../android-pos
./gradlew assembleDebug
```

Install APK di perangkat Android.

---

## 🔄 Alur Order QR

```mermaid
sequenceDiagram
    actor C as Customer
    participant W as Web Customer
    participant A as Backend API
    participant K as Kasir
    participant B as Barista

    C->>W: Scan QR meja
    W->>A: GET /m/:token
    A-->>W: Menu + info meja
    C->>W: Pilih item & checkout
    W->>A: POST /m/:token/orders
    alt Bayar QRIS Online
        W->>A: POST /pay
        A-->>W: QR QRIS
        C->>A: Bayar
        A->>A: Status → DIBAYAR
    else Bayar di Kasir
        K->>A: Konfirmasi pembayaran
        A->>A: Status → DIBAYAR
    end
    A->>B: Push order (ANTRIAN)
    B->>A: DIPROSES → SIAP → SELESAI
    A-->>W: Update status real-time
```

### State Order

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> MENUNGGU_PEMBAYARAN: checkout
    MENUNGGU_PEMBAYARAN --> DIBAYAR: bayar QRIS / konfirmasi kasir
    MENUNGGU_PEMBAYARAN --> KEDALUWARSA: timeout 15 menit
    MENUNGGU_PEMBAYARAN --> DIBATALKAN: customer batal
    DIBAYAR --> ANTRIAN: masuk antrian barista
    ANTRIAN --> DIPROSES
    DIPROSES --> SIAP
    SIAP --> SELESAI
    DIBAYAR --> REFUND: void / refund
```

---

## 🗺️ Roadmap

| Fase | Durasi | Deliverable | Status |
|---|---|---|---|
| **Persiapan** | 2 minggu | Data bisnis, hardware, akun | ✅ Selesai |
| **Fondasi Backend** | 2 minggu | Auth, DB, menu, meja, QR | ✅ Selesai |
| **Order & Payment** | 2 minggu | QR order, POS, Midtrans QRIS, antrian | ✅ Selesai |
| **Stock & Shift** | 1 minggu | Stok, resep auto-deduct, jadwal, absensi | ✅ Selesai |
| **Offline & Printer** | 1 minggu | Mode offline Room/sync, cetak thermal 58mm | ✅ Selesai |
| **Reports & Finance** | 1 minggu | Laporan harian, tutup kasir, export CSV | ✅ Selesai |
| **Testing & Deploy** | 1 minggu | UAT, deploy production, training | 🟡 In Progress |

### MVP Scope
- [x] Database schema & migrations (`001`–`011`)
- [x] Seed data awal (meja, QR, user, kategori & menu)
- [x] Auth PIN + JWT & RBAC
- [x] QR Order + Midtrans QRIS (`web-customer`)
- [x] Web POS + antrian barista + manajemen meja & rapat (`web-dashboard`)
- [x] Stok + resep auto-deduct + alert stok minimum
- [x] Jadwal shift + absensi clock-in/clock-out
- [x] Tutup kasir + selisih kas + pengeluaran
- [x] Laporan omzet harian + export CSV
- [x] Mode offline + sync (`/v1/sync/batch` & `android-pos`)
- [x] Printer thermal (Web 58mm print & Android ESC/POS Bluetooth)

---

## 📚 Dokumentasi

| Dokumen | Lokasi | Deskripsi |
|---|---|---|
| PRD | [`docs/prd.md`](./docs/prd.md) | Product Requirements Document |
| OpenAPI Spec | [`docs/openapi.yaml`](./docs/openapi.yaml) | Kontrak API lengkap |
| Wireframes | [`docs/wireframes.md`](./docs/wireframes.md) | Wireframe halaman utama |
| Issue List MVP | [`docs/issues-mvp.md`](./docs/issues-mvp.md) | 64 issue pengembangan |
| Progress Checklist | [`docs/checklist.md`](./docs/checklist.md) | Checklist progres fitur & modul |
| SOP Kasir | [`docs/sop/kasir.md`](./docs/sop/kasir.md) | Standar operasional kasir |
| SOP Barista | [`docs/sop/barista.md`](./docs/sop/barista.md) | Standar operasional barista |
| SOP Manager | [`docs/sop/manager.md`](./docs/sop/manager.md) | Standar operasional manager |

---

## 🔐 Environment Variables

Setiap service memiliki `.env.example`:

```env
# backend-api/.env.example
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://cafe:cafe_pass@localhost:5433/cafe_db
REDIS_URL=redis://localhost:6379
JWT_SECRET=change-me
MIDTRANS_SERVER_KEY=your-key
```

> ⚠️ **Jangan pernah commit file `.env` asli ke repository.**

---

## 🧪 Testing

```bash
# Backend
cd backend-api && npm test

# Web Customer
cd web-customer && npm run lint && npm run build

# Web Dashboard
cd web-dashboard && npm run lint && npm run build

# Android
cd android-pos && ./gradlew lint test
```

---

## 🤝 Kontribusi

Repository ini bersifat **proprietary**. Kontribusi hanya diperbolehkan untuk pihak yang telah mendapat izin tertulis dari pemilik proyek.

Untuk pelaporan bug atau usulan fitur internal, gunakan template issue yang tersedia di `.github/ISSUE_TEMPLATE/`.

---

<div align="center">

  **Cafe All-in-One** · Built with ☕ and precision  
  © 2024 kinzx. All rights reserved.

</div>
