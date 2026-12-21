# SOP Barista

## 1. Sebelum & Awal Shift

1. Pastikan notifikasi **pengingat shift** aktif di HP (H-1 & 2 jam sebelum shift).
2. Jika ingin mengajukan jadwal minggu/bulan depan, isi di menu **Jadwal → Isi Ketersediaan** (berbeda per akun).
3. Login ke app Android barista dengan akun pribadi.
4. **Clock-in** di Beranda / menu Absensi.
5. Cek **Checklist Buka Bar**:
   - Mesin espresso menyala & stabil
   - Grinder bersih
   - Stok susu cukup
   - Cup & lid cukup
   - Area bar bersih
6. Cek **Antrian Order** — pastikan tidak ada order pending dari shift sebelumnya.

## 2. Terima Order

1. Order masuk otomatis ke **Antrian** setelah dibayar.
2. Notifikasi suara/getar muncul.
3. Buka order → lihat detail item + catatan.
4. Tekan **DIPROSES** → status berubah, customer lihat di web.
5. Buat minuman sesuai resep.
6. Tekan **SIAP** → customer lihat status siap.
7. Serahkan ke customer / kasir.
8. Tekan **SELESAI** → order selesai.

## 3. Catatan Item

Perhatikan catatan customer:
- Less sugar / no sugar
- Extra shot
- Oat milk / almond milk
- Hot / iced
- Tanpa whipped cream

Jika catatan tidak jelas, konfirmasi ke kasir sebelum membuat.

## 4. Stok Bahan

1. Jika bahan habis, tekan **Catat Stok Habis**.
2. Pilih bahan → input qty → simpan.
3. Sistem kurangi stok & kirim alert ke manager.
4. Jika stok kritis, tampilkan banner di layar barista.

**Jangan** mengambil bahan dari supplier tanpa dicatat.

## 5. Waste

1. Jika bahan rusak/tumpah, tekan **Catat Waste**.
2. Pilih bahan → input qty → pilih alasan.
3. Simpan → stok berkurang & tercatat di laporan waste.

## 6. Akhir Shift

1. Cek **Checklist Tutup Cafe**:
   - Mesin espresso dibersihkan
   - Grinder dibersihkan
   - Sisa susu dibuang
   - Area bar bersih
   - Stok opname bahan kritis
2. **Clock-out** di menu Absensi.
3. Isi **Handover Shift**:
   - Stok kritis
   - Order pending
   - Catatan penting
4. Konfirmasi handover ke barista shift berikutnya.

## 7. Mode Offline

- Antrian order dari QR tidak masuk saat offline.
- Order manual dari kasir tetap masuk via sync lokal.
- Update status tetap bisa dilakukan → sync saat online.
- Jangan restart app saat offline (data lokal bisa hilang jika belum sync).

## 8. Yang Tidak Boleh Dilakukan

- ❌ Menerima order sebelum status `DIBAYAR`
- ❌ Mengubah status tanpa benar-benar membuat minuman
- ❌ Mengambil bahan tanpa catat stok
- ❌ Meninggalkan bar tanpa handover
