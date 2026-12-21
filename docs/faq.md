# FAQ — Cafe All-in-One

Pertanyaan yang sering diajukan seputar sistem operasional **Cafe All-in-One** (Web Customer, Web Dashboard & POS, Android Barista App, Backend API, Pembayaran, dan Server).

---

## 1. Umum & Arsitektur

### Apa itu Cafe All-in-One?
Sistem operasional cafe terintegrasi dalam satu ekosistem:
- **Web Customer (`web-customer/`)**: QR order per meja tanpa install aplikasi.
- **Web Dashboard & Web POS (`web-dashboard/`)**: aplikasi utama untuk **Owner, Manager, dan Kasir** (POS manual, konfirmasi bayar QR, sesi kasir, cetak struk 58mm, manajemen menu/meja/QR/stok/resep/shift/laporan/audit/karyawan).
- **Android Barista App (`android-pos/`)**: aplikasi mobile khusus **Barista/Staf** per akun (Beranda shift, Antrian order, Jadwal pribadi & isi ketersediaan, pengingat shift H-1 & 2 jam, resep cepat, stok/waste, checklist & handover).
- **Backend API (`backend-api/`)**: NestJS + PostgreSQL + Socket.io sebagai pusat data dan otorisasi semua aplikasi.

### Kenapa `backend-api/` dipisah dari frontend?
Agar satu sumber kebenaran (*single source of truth*) dan satu database bisa dipakai bersamaan oleh Web Customer, Web Dashboard/POS, dan Android Barista App dengan keamanan RBAC, validasi server, serta update real-time yang konsisten.

### Kenapa Android sekarang khusus Barista, bukan Kasir POS?
Karena layar laptop/tablet dengan `web-dashboard/` lebih nyaman untuk kasir (menu lebar, hitung kembalian, manajemen meja & cetak nota 58mm). Aplikasi Android difokuskan untuk mobilitas barista di area bar dan jadwal pribadi per akun.

---

## 2. Customer & Pembayaran QRIS

### Apakah customer harus install aplikasi atau login untuk memesan?
Tidak. Customer cukup scan QR di meja, pilih menu, isi nama panggilan, lalu bayar.

### Metode pembayaran apa saja yang didukung?
- **QRIS Online** via **Midtrans** (otomatis terkonfirmasi lewat webhook & auto-sync status).
- **Bayar di Kasir** (kasir mengonfirmasi pembayaran di Web Dashboard sebelum order masuk antrian barista).

### Kenapa order QR belum masuk ke antrian barista?
Sesuai alur pencegahan order palsu, order baru masuk antrian barista setelah status berubah menjadi **`DIBAYAR`**. Order yang belum dibayar otomatis **kedaluwarsa setelah 15 menit**.

### Kenapa simulator QRIS Midtrans Sandbox sempat menampilkan `error=2603`?
Di mode Sandbox Midtrans, acquirer `gopay` gagal diproses simulator. Backend sudah diatur otomatis memakai `airpay shopee` saat Sandbox dan `gopay` saat Production (bisa diubah lewat `MIDTRANS_QRIS_ACQUIRER`).

---

## 3. Android Barista App & Jadwal Shift

### Apa saja isi menu utama di Android Barista App?
Ada 4 tab:
1. **Beranda**: kartu shift berikutnya, tombol **Clock-In / Clock-Out**, ringkasan antrian aktif & stok kritis.
2. **Antrian**: order real-time dari Web Customer/Kasir (`DIPROSES` → `SIAP` → `SELESAI`).
3. **Jadwal**: **Kalender Saya** (berbeda per akun), **Isi Ketersediaan / Pengajuan Shift**, dan pengaturan **Pengingat Otomatis**.
4. **Bar & SOP**: lihat takaran **Resep** menu, catat **Stok Habis / Waste**, dan isi **Checklist & Handover Shift**.

### Bagaimana cara pengingat shift bekerja?
Aplikasi Android menjadwalkan notifikasi lokal melalui **WorkManager** untuk setiap jadwal shift akun tersebut:
- **H-1 pukul 19:00**
- **2 jam sebelum jam mulai shift**

Pastikan izin **Notifikasi** di HP Android sudah diizinkan agar pengingat tetap muncul saat aplikasi ditutup.

### Apakah setiap barista bisa mengisi jadwalnya sendiri?
Ya. Setiap akun login ke tab **Jadwal → Isi Ketersediaan** untuk mengajukan preferensi shift (`pagi`, `malam`, atau `libur`) beserta catatan. Manager/Owner kemudian menetapkan jadwal final di Web Dashboard.

### Apa fungsi file `CashierPosScreen`, `PendingPaymentScreen`, dan `CashSessionScreen` di folder `android-pos/`?
File tersebut dipertahankan sebagai kode referensi/cadangan dari desain awal (mode kasir offline), tetapi sudah tidak ditampilkan pada menu utama App Barista.

---

## 4. Printer Thermal & Perangkat

### Bagaimana cara mencetak struk dari Web POS?
Gunakan tombol cetak struk **58mm** di `web-dashboard/` (format `@media print` thermal):
- Di **laptop/PC**: sambungkan printer USB/Bluetooth lalu pilih printer thermal saat dialog print muncul.
- Di **HP/tablet Android**: gunakan aplikasi jembatan cetak seperti **RawBT** atau printer USB/Bluetooth.

---

## 5. Server, Deploy & Keamanan

### Di mana aplikasi ini di-deploy?
Di VM Ubuntu **Proxmox** (`cafe-allinone`) menggunakan **Docker Compose** dan **Cloudflare Tunnel**:
- API: `https://api.lab-sigma.web.id/v1` (cek sehat: `/v1/health`)
- Customer: `https://order.lab-sigma.web.id`
- Dashboard/POS: `https://dash.lab-sigma.web.id`

Setiap push ke branch **`gorgonian`** memicu **GitHub Actions auto-deploy** ke server `cafe-vm`.

### Apa saja langkah keamanan wajib sebelum go-live?
1. Pastikan `JWT_SECRET` di `backend-api/.env` server adalah string acak yang kuat (API akan menolak berjalan di production jika masih default).
2. Segera ganti PIN default `123456` pada seluruh akun bawaan (`Owner`, `Manager`, `Kasir`, `Barista`) atau hapus akun yang tidak dipakai (fitur hapus akun khusus **Owner**).
3. Jangan pernah commit file `.env` asli ke GitHub.
4. Pindahkan Midtrans dari Sandbox ke Production dan arahkan Notification URL ke `https://api.lab-sigma.web.id/v1/payments/webhook/midtrans`.
5. Jalankan backup database harian (`infra/backup.sh`).

### Apa yang harus dilakukan jika Owner lupa menghapus akun lama atau salah hapus karyawan?
Hanya **Owner** yang dapat menghapus akun (dan tidak bisa menghapus akunnya sendiri). Saat akun dihapus, riwayat order, kas, absensi, dan audit log **tetap tersimpan** (referensi user dilepas ke `NULL`).

### Apakah kode di repositori ini boleh diubah atau disalin pihak lain?
Tidak. Proyek ini bersifat **Proprietary — All Rights Reserved**. Dilarang mengubah, menyalin, atau mendistribusikan ulang kode maupun aset tanpa izin tertulis dari pemilik repositori.
