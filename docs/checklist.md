# Checklist Progress Proyek — Cafe All-in-One

Dokumen ini melacak status pengerjaan proyek dari fondasi hingga rilis MVP.

---

## 1. Setup & Infrastruktur Proyek
- [x] Pemisahan file spesifikasi & struktur folder (`docs/`, `backend-api/`, `web-customer/`, `web-dashboard/`, `android-pos/`, `shared/`, `infra/`, `.github/`)
- [x] Inisialisasi repositori GitHub private (`kinzx/cafe-allinone`)
- [x] Penambahan icon proyek (`assets/icon.jpeg`) dan `README.md` utama
- [x] Setup database PostgreSQL lokal (`cafe_db`, port `5433`)
- [x] Jalankan SQL migration `001`–`009` (`npm run migrate`)
- [x] Jalankan seed data awal `010` (`npm run seed`)
- [ ] Setup Redis lokal untuk cache/queue/WebSocket adapter
- [ ] Uji Docker Compose & Nginx (`infra/docker-compose.yml`, `infra/nginx/nginx.conf`)

---

## 2. Backend API (`backend-api/` — NestJS + PostgreSQL)

### Fondasi (Selesai)
- [x] Kerangka NestJS (`/v1` prefix, `ValidationPipe`, CORS, `ConfigModule`)
- [x] Database layer (`DatabaseModule`, `DatabaseService`, `migrate.ts`, `seed.ts`)
- [x] Guards & Decorators (`JwtAuthGuard`, `RolesGuard`, `@Roles()`, `@CurrentUser()`)
- [x] Module **Auth** (`POST /v1/auth/login` PIN + JWT, `GET /v1/auth/me`)
- [x] Module **Users** (`GET/POST/PATCH /v1/users`)
- [x] Module **Tables & QR** (`GET /v1/pos/tables`, `PATCH /v1/pos/tables/:id/status`, `POST /v1/pos/tables/:id/qr/regenerate`, `GET /v1/m/:token`)
- [x] Module **Menus & Categories** (`GET/POST/PATCH /v1/menus`, `GET/POST /v1/menus/categories`)
- [x] Verifikasi `npm run build`, `npm run lint`, dan `npm test` (4 suites, 7 unit tests)
- [x] Uji endpoint live dengan `npm run start:dev` (login user seed, QR menu, tables, menus)

### Fitur Inti MVP (Selesai)
- [x] Module **Orders & Payments** (`POST /v1/m/:token/orders`, `GET /v1/m/:token/orders`, `GET /v1/m/:token/orders/:orderId`, `POST .../pay`, `DELETE .../cancel`)
- [x] POS Orders & Konfirmasi Kasir (`POST /v1/pos/orders`, `GET /v1/pos/orders/pending-payment`, `PATCH .../confirm-payment`, `PATCH .../void`)
- [x] Webhook QRIS (`POST /v1/payments/webhook/qris`)
- [x] Integrasi Payment Gateway Midtrans Core API QRIS (`/v2/charge` + auto-sync `/v2/{orderId}/status` + webhook `POST /v1/payments/webhook/midtrans`)
- [x] Module **Barista Queue** (`GET /v1/barista/queue`, `PATCH /v1/barista/orders/:orderId/status`)
- [x] **WebSocket (`Socket.io`)** events (`order.created`, `order.status.changed`, `stock.low`, `shift.reminder`) + `GET /v1/health`
- [x] Module **Stock & Recipes** (`GET/POST/PATCH /v1/ingredients`, `POST /v1/ingredients/:id/movements`, `GET /v1/stock/alerts`, `GET/POST /v1/recipes`, auto-deduct resep saat order dibayar)
- [x] Module **Cash Sessions & Expenses** (`GET /v1/pos/cash-sessions/current`, `POST /v1/pos/cash-sessions/open`, `POST .../close`, `GET/POST /v1/expenses`)
- [x] Module **Shifts & Attendance** (`GET/POST /v1/shifts`, `POST /v1/shifts/:id/assign`, `POST /v1/attendance/clock-in`, `POST /v1/attendance/clock-out`)
- [x] Module **Reports** (`GET /v1/reports/daily`, `GET /v1/reports/shift/:shiftId`)
- [x] Module **Sync** (`POST /v1/sync/batch` idempotent)
- [x] Auto-cancel timeout 15 menit (`OrderTimeoutService` scheduler), pengingat shift otomatis (`ShiftReminderService` + `GET /v1/shifts/reminders`), Audit Log (`GET /v1/audit-logs`), dan export Excel/PDF/CSV di `web-dashboard/`

---

## 3. Aplikasi Klien (Dalam Pengerjaan)
- [x] **Web Customer (`web-customer/`)** — Scan QR meja (`/m/:token`), daftar menu & pencarian, cart + catatan item, checkout QRIS/kasir, pantau status order auto-refresh (`/m/:token/order/:orderId`)
- [x] **Web Dashboard & Web POS (`web-dashboard/`)** — Tema hitam-putih liquid glass lengkap: POS Kasir manual + hitung kembalian + cetak struk 58mm, Antrian Barista & Konfirmasi QR dengan badge + bunyi notifikasi, Sesi Kasir (buka/tutup shift & pengeluaran), Menu & Harga, Meja & QR (dinamis + ruang rapat), Stok & Resep (alert kritis + mutasi + resep), Shift & Absensi (clock-in/out), Laporan Omzet Harian + Export Excel/PDF/CSV, Audit Log, dan Manajemen Karyawan (hapus akun khusus Owner)
- [x] **Android Barista App (`android-pos/` — pivot dari POS Kasir ke App Khusus Barista)**
  - Basis: Kotlin + Jetpack Compose (hitam-putih liquid glass), Login PIN (tanpa default pre-fill), Antrian barista + Socket.io real-time, Room offline + WorkManager, GitHub Actions APK build
  - Fitur Barista v1.1 (selesai):
    - [x] Ganti menu bawah ke 4 tab khusus Barista (**Beranda**, **Antrian**, **Jadwal**, **Bar & SOP**)
    - [x] Fitur **Jadwal Shift Pribadi** per akun + **Isi Ketersediaan / Request Jadwal** (`GET /v1/shifts/my`, `GET/POST/DELETE /v1/shifts/requests`)
    - [x] **Pengingat Shift Otomatis** (notifikasi lokal WorkManager H-1 pukul 19:00 & 2 jam sebelum shift)
    - [x] **Absensi Clock-In / Clock-Out** langsung dari Beranda (`GET /v1/attendance/current`)
    - [x] Tab **Bar & SOP** (resep cepat minuman, catat stok habis/waste, checklist buka/tutup bar & handover `/v1/barista/handovers`)

---

## 4. QA, Security & Go-Live (Belum)
- [ ] Integration / E2E test backend terhadap PostgreSQL test
- [ ] UAT alur SOP Kasir, Barista, dan Manager (`docs/sop/*.md`)
- [ ] Ganti PIN default user seed (`123456`) sebelum production
- [ ] Setup CI/CD GitHub Actions & backup database harian (`infra/backup.sh`)
