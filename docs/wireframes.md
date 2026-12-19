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

## 4.4 Android Kasir — POS

```
┌──────────────────────────────────────┐
│ ☰  Kasir · Shift Pagi    🔔 3       │
├──────────────┬───────────────────────┤
│ MEJA         │  ORDER                │
│ [1][2][3]    │  Latte x1   28.000    │
│ [4][5][6]    │  Americano x2 44.000  │
│ ...          │  ─────────────────    │
│ [22]         │  Subtotal 72.000      │
│              │  Pajak     7.200      │
│ ● Kosong     │  Total    79.200      │
│ ● Terisi     │                       │
│ ● Menunggu   │  [Cash] [QRIS] [Debit]│
│              │  [   BAYAR   ]        │
└──────────────┴───────────────────────┘
```

## 4.5 Android Kasir — Pembayaran Tertunda

```
┌──────────────────────────────────────┐
│ ← Pembayaran Tertunda (3)            │
├──────────────────────────────────────┤
│ Meja 7 · Andi · Rp 79.200            │
│  [Konfirmasi Bayar]  [Batal]         │
├──────────────────────────────────────┤
│ Meja 12 · Sari · Rp 45.000           │
│  [Konfirmasi Bayar]  [Batal]         │
├──────────────────────────────────────┤
│ Meja 3 · Budi · Rp 32.000            │
│  [Konfirmasi Bayar]  [Batal]         │
└──────────────────────────────────────┘
```

## 4.6 Android Barista — Antrian

```
┌──────────────────────────────────────┐
│ ☰  Barista · Antrian (5)             │
├──────────────────────────────────────┤
│ #A12 · Meja 7 · Andi                 │
│  Latte x1 (less sugar)               │
│  Americano x2                        │
│  [ DIPROSES ] [ SIAP ] [ SELESAI ]   │
├──────────────────────────────────────┤
│ #A13 · Meja 12 · Sari                │
│  Cappuccino x1                       │
│  [ DIPROSES ] [ SIAP ] [ SELESAI ]   │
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
