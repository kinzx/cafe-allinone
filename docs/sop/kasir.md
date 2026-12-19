# SOP Kasir

## 1. Buka Shift

1. Login ke app Android kasir.
2. Pilih **Buka Shift**.
3. Input **kas awal** (uang tunai di laci).
4. Konfirmasi → shift aktif.

**Catatan:** Kas awal harus sesuai fisik uang di laci. Jika tidak sesuai, laporkan ke manager sebelum buka shift.

## 2. Terima Order QR

1. Customer scan QR meja → order masuk dengan status `menunggu_pembayaran` (jika bayar di kasir).
2. Buka menu **Pembayaran Tertunda**.
3. Cek nama customer & nomor meja.
4. Terima pembayaran (cash/QRIS/debit).
5. Tekan **Konfirmasi Bayar** → order masuk antrian barista.
6. Cetak struk jika diminta.

**Jika order kadaluwarsa (>15 menit):** order otomatis batal. Customer harus order ulang.

## 3. Input Order Manual

1. Tekan **Order Baru**.
2. Pilih meja (1–22) atau **Takeaway**.
3. Pilih menu → tambah ke cart.
4. Tambah catatan item jika perlu (less sugar, extra shot, dll).
5. Tekan **Bayar**.
6. Pilih metode pembayaran.
7. Konfirmasi → order masuk antrian barista.
8. Cetak struk.

## 4. Void / Refund

1. Cari order di daftar transaksi.
2. Tekan **Void**.
3. Pilih alasan (salah input, customer batal, dll).
4. Konfirmasi → order dibatalkan.
5. Jika sudah bayar, lakukan refund sesuai metode pembayaran.

**Catatan:** Void harus dicatat di audit log. Laporkan ke manager jika void > 3x per shift.

## 5. Tutup Shift

1. Tekan **Tutup Shift**.
2. Sistem tampilkan:
   - Total omzet shift
   - Total per metode pembayaran
   - Expected cash (kas awal + cash masuk - cash keluar)
3. Hitung fisik uang di laci.
4. Input **kas akhir**.
5. Sistem hitung selisih:
   - `diff = kas akhir - expected`
6. Jika selisih > Rp 10.000, laporkan ke manager.
7. Konfirmasi → shift ditutup.
8. Cetak laporan shift.

## 6. Handover ke Shift Berikutnya

1. Catat di aplikasi:
   - Order pending
   - Stok kritis
   - Kas awal shift berikutnya
   - Catatan penting (mesin rusak, supplier datang, dll)
2. Serahkan laci kas ke kasir shift berikutnya.
3. Kedua kasir konfirmasi handover di aplikasi.

## 7. Mode Offline

Jika internet mati:
1. App otomatis masuk **mode offline**.
2. QR order customer tidak aktif.
3. Kasir tetap bisa input order manual + bayar cash.
4. Struk tetap bisa dicetak (printer Bluetooth).
5. Semua transaksi disimpan lokal.
6. Saat online kembali → sync otomatis.
7. Cek order QR yang masuk selama offline di menu **Sync Status**.

## 8. Yang Tidak Boleh Dilakukan

- ❌ Membuka shift tanpa input kas awal
- ❌ Menutup shift tanpa hitung fisik uang
- ❌ Void transaksi tanpa alasan
- ❌ Meminjam uang dari laci kas
- ❌ Meninggalkan kasir tanpa handover
