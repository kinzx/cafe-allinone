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

  Sistem operasional cafe terintegrasi untuk **22 meja** dan **7 karyawan** — mempercepat order, menjaga akurasi kas & stok, mengelola jadwal shift, dan memantau laporan secara real-time.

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
- POS manual + assign meja (22 meja)
- Layar pembayaran tertunda untuk order QR
- Antrian barista: `antrian → diproses → siap → selesai`
- Cetak struk thermal (Bluetooth / USB)
- Buka / tutup shift + selisih kas
- **Mode offline** + sinkronisasi otomatis

### 📊 Web Dashboard (Owner & Manager)
- Manajemen menu, kategori, harga, resep
- Manajemen meja + generate QR
- Manajemen karyawan & role
- Kalender jadwal shift pagi/malam (slot 1–2)
- Absensi & pengingat shift
- Stok bahan baku + alert stok minimum
- Laporan omzet harian & per shift
- Export Excel / PDF
- Audit log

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
npm run seed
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

Pantau progres detail di [`docs/checklist.md`](./docs/checklist.md).

| Fase | Durasi | Deliverable | Status |
|---|---|---|---|
| **Persiapan** | 2 minggu | Data bisnis, hardware, akun | ✅ Selesai |
| **Fondasi Backend** | 2 minggu | Auth, DB, menu, meja, QR | ✅ Selesai |
| **Order & Payment** | 2 minggu | QR order, POS, QRIS, antrian | ⏳ Planned |
| **Stok, Shift & Sync** | 2 minggu | Resep, alert stok, shift, absensi, offline sync | ⏳ Planned |
| **Client Apps & Go-Live** | 2 minggu | Web Customer, Dashboard, Android POS, UAT | ⏳ Planned |

---

## 🔒 License & Copyright

**PROPRIETARY — ALL RIGHTS RESERVED.**

Seluruh kode sumber, skema database, dokumentasi, desain, dan aset di dalam repositori ini adalah milik eksklusif pemilik proyek (`kinzx`).

- **Dilarang keras** menyalin, memodifikasi, menggabungkan, mempublikasikan, mendistribusikan, mensublisensikan, atau menggunakan bagian mana pun dari proyek ini oleh pihak lain tanpa izin tertulis dari pemilik.
- Repositori ini bersifat **Private** dan tidak menerima perubahan dari pihak luar yang tidak berwenang.
