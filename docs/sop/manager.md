# SOP Manager

## 1. Jadwal Shift Bulanan

### Buat Jadwal
1. Buka web dashboard → **Jadwal Shift**.
2. Pilih bulan → **Buat Jadwal**.
3. Untuk setiap hari:
   - Shift Pagi: set slot 1 atau 2 orang, jam mulai–selesai.
   - Shift Malam: set slot 1 atau 2 orang, jam mulai–selesai.
4. Assign karyawan ke slot.
5. Tekan **Publish** → karyawan dapat notifikasi.

### Auto-fill
- Gunakan **Auto-fill** untuk mengisi slot kosong berdasarkan ketersediaan karyawan.
- Review hasil auto-fill sebelum publish.

### Tukar Shift
1. Karyawan ajukan tukar shift di app.
2. Manager terima notifikasi.
3. Approve / reject.
4. Jika approve → jadwal update otomatis.

### Pengingat
- Sistem kirim pengingat H-1 dan 2 jam sebelum shift.
- Jika shift belum ada orang → manager dapat alert.

## 2. Manajemen Menu

1. Buka **Menu** → **Tambah Menu**.
2. Isi: nama, kategori, harga, deskripsi, foto (opsional).
3. Tambah **Resep** (bahan + qty per porsi).
4. Aktifkan menu → muncul di web customer & POS.
5. Nonaktifkan menu jika habis → hilang dari web customer.

## 3. Stok

### Cek Stok
1. Buka **Stok** → lihat daftar bahan.
2. Banner merah = stok kritis (di bawah min_stock).
3. Klik bahan → lihat riwayat pergerakan.

### Barang Masuk
1. Buka **Stok** → **Barang Masuk**.
2. Pilih bahan → input qty → pilih supplier (opsional).
3. Simpan → stok bertambah.

### Stok Opname
1. Buka **Stok Opname**.
2. Input stok fisik semua bahan.
3. Sistem hitung selisih vs stok sistem.
4. Simpan → adjustment tercatat.

### Waste
- Lihat laporan waste mingguan.
- Jika waste > 5% total pemakaian → investigasi.

## 4. Laporan

### Harian
1. Buka **Laporan** → **Harian**.
2. Lihat: omzet, transaksi, menu terlaris, selisih kas.
3. Export Excel/PDF jika perlu.

### Per Shift
1. Buka **Laporan** → **Per Shift**.
2. Pilih shift → lihat detail.
3. Cek selisih kas per kasir.

### Mingguan/Bulanan
- Lihat tren omzet, menu terlaris, jam sibuk.
- Bandingkan dengan target.

## 5. Approval

### Void / Refund
- Manager dapat notifikasi jika kasir void > 3x per shift.
- Review alasan → approve / reject.

### Tukar Shift
- Review pengajuan → approve / reject.

### Selisih Kas
- Jika selisih > Rp 10.000 → manager investigasi.
- Catat di laporan.

## 6. Karyawan

1. Buka **Karyawan**.
2. Tambah karyawan: nama, role, nomor HP, PIN.
3. Nonaktifkan karyawan jika resign (jangan hapus — untuk audit).
4. Reset PIN jika lupa.

## 7. Checklist Harian Manager

- [ ] Cek jadwal shift hari ini — semua slot terisi?
- [ ] Cek stok kritis — sudah diorder ke supplier?
- [ ] Cek laporan kemarin — selisih kas aman?
- [ ] Cek waste — tidak ada lonjakan?
- [ ] Cek order pending — tidak ada yang stuck?
- [ ] Cek pengajuan tukar shift — sudah direspon?
- [ ] Cek jadwal bulan depan — sudah dipublish?

## 8. Yang Tidak Boleh Dilakukan

- ❌ Publish jadwal tanpa review
- ❌ Approve void tanpa cek alasan
- ❌ Ubah harga tanpa persetujuan owner
- ❌ Hapus karyawan (nonaktifkan saja)
