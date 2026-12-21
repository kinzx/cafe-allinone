# 4. Wireframe

## 4.1 Web Customer — Menu Meja

```
┌─────────────────────────────┐
│  ☕ Cafe Name      Meja 7   │
├─────────────────────────────┤
│ [Kopi] [Non-Kopi] [Makanan] │  ← tab kategori
├─────────────────────────────┤
│ ┌─────┐  Espresso           │
│ │ img │  Rp 20.000          │
│ └─────┘  [+]                │
│ ┌─────┐  Americano          │
│ │ img │  Rp 22.000          │
│ └─────┘  [+]                │
│ ┌─────┐  Latte              │
│ │ img │  Rp 28.000          │
│ └─────┘  [+]                │
├─────────────────────────────┤
│ 🛒 3 item · Rp 70.000  [Lihat]│
└─────────────────────────────┘
```

## 4.2 Web Customer — Cart & Checkout

```
┌─────────────────────────────┐
│ ← Keranjang                 │
├─────────────────────────────┤
│ Latte x1          Rp 28.000 │
│  - less sugar               │
│ Americano x2      Rp 44.000 │
├─────────────────────────────┤
│ Subtotal          Rp 72.000 │
│ Pajak 10%          Rp 7.200 │
│ Total             Rp 79.200 │
├─────────────────────────────┤
│ Nama panggilan: [_______]   │
│                             │
│ [ Bayar QRIS ]              │
│ [ Bayar di Kasir ]          │
└─────────────────────────────┘
```

## 4.3 Web Customer — Status Order

```
┌─────────────────────────────┐
│  Order #A12 · Meja 7        │
├─────────────────────────────┤
│  ✅ Dibayar                 │
│  ✅ Antrian                 │
│  🔄 Diproses                │
│  ⏳ Siap                    │
│  ⏳ Selesai                 │
├─────────────────────────────┤
│  Latte x1                   │
│  Americano x2               │
├─────────────────────────────┤
│  Total Rp 79.200            │
│  [Refresh otomatis]         │
└─────────────────────────────┘
```

## 4.4 Android Barista — Beranda (Menu Khusus Barista)

> Catatan: Menu Kasir (`POS`, `QR Kasir`, `Sesi Kasir`) kini dipusatkan di **Web Dashboard & Web POS (`web-dashboard/`)**. Aplikasi Android difokuskan untuk **Barista / Staf** per akun.

```
┌──────────────────────────────────────┐
│ Halo, Budi · Barista           [⎋]  │
├──────────────────────────────────────┤
│ ┌──────────────────────────────────┐ │
│ │ SHIFT BERIKUTNYA                 │ │
│ │ Besok · Shift Pagi (08:00–16:00) │ │
│ │ 🔔 Pengingat aktif (H-1 & 2 jam) │ │
│ └──────────────────────────────────┘ │
│                                      │
│ [   CLOCK-IN SEKARANG   ]            │
│                                      │
│ ┌──────────┐ ┌──────────┐            │
│ │ Antrian  │ │ Stok     │            │
│ │ 3 order  │ │ 2 tipis  │            │
│ └──────────┘ └──────────┘            │
│                                      │
│ Checklist Buka Bar: 3/5 selesai  [>] │
│ Catat Handover Shift             [>] │
├──────────────────────────────────────┤
│ [Beranda] [Antrian] [Jadwal] [SOP]   │
└──────────────────────────────────────┘
```

## 4.5 Android Barista — Jadwal Pribadi & Isi Ketersediaan

```
┌──────────────────────────────────────┐
│ Jadwal Saya · Desember 2026          │
├──────────────────────────────────────┤
│ [Kalender Saya] [Isi Ketersediaan]   │
├──────────────────────────────────────┤
│ Sen 22 · Pagi (08:00–16:00)  🔔 ON  │
│ Sel 23 · Libur                       │
│ Rab 24 · Malam (15:00–23:00) 🔔 ON  │
│ Kam 25 · Request: Bisa Pagi  ⏳ Menunggu│
├──────────────────────────────────────┤
│ [ + Ajukan / Isi Jadwal ]            │
│                                      │
│ Pengingat Otomatis:                  │
│ [x] H-1 (jam 19:00)                  │
│ [x] 2 jam sebelum shift              │
├──────────────────────────────────────┤
│ [Beranda] [Antrian] [Jadwal] [SOP]   │
└──────────────────────────────────────┘
```

## 4.6 Android Barista — Antrian Order

```
┌──────────────────────────────────────┐
│ Barista · Antrian (3)          🔊   │
├──────────────────────────────────────┤
│ #A12 · Meja 7 · Andi                 │
│  • Latte x1 (less sugar)             │
│  • Americano x2                      │
│  [ DIPROSES ] [ SIAP ] [ SELESAI ]   │
├──────────────────────────────────────┤
│ #A13 · Meja 12 · Sari                │
│  • Cappuccino x1                     │
│  [ DIPROSES ] [ SIAP ] [ SELESAI ]   │
├──────────────────────────────────────┤
│ [Beranda] [Antrian] [Jadwal] [SOP]   │
└──────────────────────────────────────┘
```

## 4.7 Web Dashboard — Owner

```
┌──────────────────────────────────────────────┐
│ ☕ Cafe All-in-One        Owner ▾            │
├────────┬─────────────────────────────────────┤
│ 📊 Dash│  Omzet Hari Ini    Rp 2.450.000     │
│ 🍽 Menu│  Transaksi         87               │
│ 🪑 Meja│  Menu Terlaris     Latte (23)       │
│ 👥 Kary│  Stok Kritis       3 bahan          │
│ 📅 Shif│  Selisih Kas       -Rp 5.000        │
│ 📦 Stok│                                     │
│ 📈 Lapor│  [Grafik omzet 7 hari]             │
│ 💰 Kas │                                     │
│ ⚙️ Set │  [Export Excel] [Export PDF]        │
└────────┴─────────────────────────────────────┘
```

## 4.8 Web Dashboard — Jadwal Shift

```
┌──────────────────────────────────────────────┐
│ Jadwal Shift — Desember 2024                 │
├──────┬──────────────────┬────────────────────┤
│ Tgl  │ Pagi (2 slot)    │ Malam (2 slot)     │
├──────┼──────────────────┼────────────────────┤
│ 1    │ Andi, Budi       │ Citra              │
│ 2    │ Andi, Dedi       │ Citra, Eka         │
│ 3    │ Budi, Dedi       │ Eka                │
│ ...  │                  │                    │
├──────┴──────────────────┴────────────────────┤
│ [+ Tambah Shift]  [Auto-fill]  [Publish]      │
└──────────────────────────────────────────────┘
```
