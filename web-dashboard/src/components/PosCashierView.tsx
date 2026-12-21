import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { getCategoryIcon } from '../lib/categoryIcon';
import { formatRupiah, shortOrderCode } from '../lib/format';
import {
  CafeTable,
  MenuCategory,
  MenuItem,
  Order,
  PaymentMethod,
} from '../lib/types';

interface PosCashierViewProps {
  cashierName: string;
  onPaymentSuccess?: (order: Order) => void;
}

interface CartEntry {
  menu: MenuItem;
  qty: number;
  note: string;
}

const PAYMENT_METHODS: { key: PaymentMethod; label: string }[] = [
  { key: 'cash', label: 'Cash' },
  { key: 'qris', label: 'QRIS' },
  { key: 'debit', label: 'Debit' },
  { key: 'credit', label: 'Kredit' },
  { key: 'ewallet', label: 'E-Wallet' },
];

export function PosCashierView({
  cashierName,
  onPaymentSuccess,
}: PosCashierViewProps) {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [cashTendered, setCashTendered] = useState('');
  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [submitting, setSubmitting] = useState(false);

  const [receiptOrder, setReceiptOrder] = useState<{
    order: Order;
    method: PaymentMethod;
    tableLabel: string;
    cashPaid?: number;
    change?: number;
  } | null>(null);

  const loadCatalog = useCallback(async () => {
    try {
      const [cats, items, tbls] = await Promise.all([
        api.getCategories(),
        api.getActiveMenus(),
        api.getTables(),
      ]);
      setCategories(cats.filter((c) => c.active));
      setMenus(items);
      setTables(tbls);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat katalog POS');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((m) => {
      const catOk =
        selectedCategoryId === 'all' || m.categoryId === selectedCategoryId;
      const searchOk =
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.description ?? '').toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [menus, selectedCategoryId, search]);

  const cartList = useMemo(() => Object.values(cart), [cart]);
  const totalQty = useMemo(
    () => cartList.reduce((sum, item) => sum + item.qty, 0),
    [cartList],
  );
  const total = useMemo(
    () => cartList.reduce((sum, item) => sum + item.menu.price * item.qty, 0),
    [cartList],
  );

  const cashTenderedNum = Number(cashTendered) || 0;
  const cashChange =
    paymentMethod === 'cash' && cashTenderedNum >= total
      ? cashTenderedNum - total
      : 0;

  const addItem = (menu: MenuItem) => {
    setCart((prev) => {
      const cur = prev[menu.id];
      return {
        ...prev,
        [menu.id]: { menu, qty: (cur?.qty ?? 0) + 1, note: cur?.note ?? '' },
      };
    });
  };

  const updateQty = (menuId: string, delta: number) => {
    setCart((prev) => {
      const cur = prev[menuId];
      if (!cur) return prev;
      const next = cur.qty + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[menuId];
        return copy;
      }
      return { ...prev, [menuId]: { ...cur, qty: next } };
    });
  };

  const updateNote = (menuId: string, note: string) => {
    setCart((prev) => {
      const cur = prev[menuId];
      if (!cur) return prev;
      return { ...prev, [menuId]: { ...cur, note } };
    });
  };

  const handleCheckout = async () => {
    if (cartList.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const order = await api.createPosOrder({
        ...(selectedTableId ? { tableId: selectedTableId } : {}),
        ...(customerName.trim() ? { customerName: customerName.trim() } : {}),
        paymentMethod,
        items: cartList.map((item) => ({
          menuId: item.menu.id,
          qty: item.qty,
          ...(item.note.trim() ? { note: item.note.trim() } : {}),
        })),
      });

      const tableObj = tables.find((t) => t.id === selectedTableId);
      setReceiptOrder({
        order,
        method: paymentMethod,
        tableLabel: tableObj ? `Meja ${tableObj.number}` : 'Takeaway',
        ...(paymentMethod === 'cash' && cashTenderedNum >= total
          ? { cashPaid: cashTenderedNum, change: cashTenderedNum - total }
          : {}),
      });
      onPaymentSuccess?.({
        ...order,
        tableNumber: tableObj?.number ?? order.tableNumber,
        customerName: customerName.trim() || order.customerName,
      });

      setCart({});
      setCustomerName('');
      setCashTendered('');
      setSelectedTableId('');
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pesanan');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-zinc-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memuat POS
        Kasir...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-zinc-950">
          Web POS Kasir
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          Input pesanan manual, pilih meja, konfirmasi pembayaran, dan cetak
          struk thermal 58mm.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_270px] md:grid-cols-[minmax(0,1fr)_290px] lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_360px] gap-4 items-start">
        {/* Left: Table Selector + Search + Menu Grid */}
        <div className="min-w-0 space-y-4">
          {/* Search + Category Pills */}
          <div className="liquid-glass rounded-3xl p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari menu cepat..."
                className="w-full pl-9 pr-4 py-2 rounded-2xl bg-white/80 border border-black/10 text-sm text-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('all')}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  selectedCategoryId === 'all'
                    ? 'liquid-glass-dark text-white'
                    : 'liquid-pill text-zinc-700 hover:bg-white'
                }`}
              >
                Semua
              </button>
              {categories.map((cat) => {
                const CatIcon = getCategoryIcon(cat.name);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                      selectedCategoryId === cat.id
                        ? 'liquid-glass-dark text-white'
                        : 'liquid-pill text-zinc-700 hover:bg-white'
                    }`}
                  >
                    <CatIcon className="w-3.5 h-3.5" />
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Menu Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredMenus.map((menu) => {
              const inCart = cart[menu.id];
              const catName =
                categories.find((c) => c.id === menu.categoryId)?.name ?? '';
              const CatIcon = getCategoryIcon(catName);
              return (
                <button
                  key={menu.id}
                  type="button"
                  onClick={() => addItem(menu)}
                  className="text-left liquid-glass rounded-3xl p-4 hover:bg-white/85 transition flex flex-col justify-between gap-3 relative"
                >
                  {inCart && (
                    <span className="absolute top-3 right-3 min-w-[24px] h-6 px-1.5 rounded-full bg-zinc-950 text-white text-xs font-bold flex items-center justify-center">
                      {inCart.qty}
                    </span>
                  )}
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-black/[0.04] border border-black/[0.06] overflow-hidden flex items-center justify-center shrink-0 text-zinc-800">
                      {menu.imageUrl ? (
                        <img
                          src={menu.imageUrl}
                          alt={menu.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <CatIcon className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0 pr-6">
                      <p className="font-semibold text-sm text-zinc-950 leading-snug">
                        {menu.name}
                      </p>
                      {menu.description && (
                        <p className="text-[11px] text-zinc-500 line-clamp-2 mt-0.5">
                          {menu.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-black/[0.06]">
                    <span className="font-bold text-sm text-zinc-950">
                      {formatRupiah(menu.price)}
                    </span>
                    <span className="text-[11px] font-semibold text-zinc-600 flex items-center gap-0.5">
                      <Plus className="w-3.5 h-3.5" /> Tambah
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Dark Liquid Glass Checkout Cart Sidebar */}
        <aside className="liquid-glass-dark text-white rounded-3xl p-4 space-y-3.5 sm:sticky sm:top-4 sm:max-h-[calc(100vh-2rem)] sm:overflow-y-auto">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              Order Kasir ({totalQty} item)
            </h3>
            {cartList.length > 0 && (
              <button
                type="button"
                onClick={() => setCart({})}
                className="text-[11px] text-zinc-400 hover:text-white"
              >
                Kosongkan
              </button>
            )}
          </div>

          {/* Table & Customer */}
          <div className="grid grid-cols-2 gap-2">
            <select
              value={selectedTableId}
              onChange={(e) => setSelectedTableId(e.target.value)}
              className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-white"
            >
              <option value="" className="text-zinc-950">
                Takeaway
              </option>
              {tables.map((t) => (
                <option key={t.id} value={t.id} className="text-zinc-950">
                  Meja {t.number} ({t.status})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nama customer"
              className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs text-white placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-white"
            />
          </div>

          {/* Cart Items */}
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {cartList.length === 0 ? (
              <p className="text-center text-xs text-zinc-400 py-8">
                Klik menu di sebelah kiri untuk menambahkan ke order.
              </p>
            ) : (
              cartList.map((item) => (
                <div
                  key={item.menu.id}
                  className="p-3 rounded-2xl bg-white/[0.07] border border-white/10 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">
                        {item.menu.name}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {formatRupiah(item.menu.price * item.qty)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateQty(item.menu.id, -1)}
                        className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center hover:bg-white/20"
                      >
                        {item.qty === 1 ? (
                          <Trash2 className="w-3 h-3" />
                        ) : (
                          <Minus className="w-3 h-3" />
                        )}
                      </button>
                      <span className="w-6 text-center text-xs font-bold">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.menu.id, 1)}
                        className="w-6 h-6 rounded-lg bg-white text-zinc-950 flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={item.note}
                    onChange={(e) => updateNote(item.menu.id, e.target.value)}
                    placeholder="Catatan (less sugar, ice...)"
                    className="w-full rounded-lg bg-black/30 border border-white/10 px-2.5 py-1 text-[11px] text-white placeholder:text-zinc-500"
                  />
                </div>
              ))
            )}
          </div>

          {/* Payment Methods */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            <p className="text-[11px] text-zinc-400 font-semibold uppercase tracking-wider">
              Metode Pembayaran
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PAYMENT_METHODS.map((pm) => (
                <button
                  key={pm.key}
                  type="button"
                  onClick={() => setPaymentMethod(pm.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    paymentMethod === pm.key
                      ? 'bg-white text-zinc-950'
                      : 'bg-white/10 text-zinc-300 hover:bg-white/20'
                  }`}
                >
                  {pm.label}
                </button>
              ))}
            </div>

            {paymentMethod === 'cash' && total > 0 && (
              <div className="space-y-1.5 pt-1">
                <input
                  type="number"
                  min={0}
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  placeholder="Uang diterima (opsional untuk hitung kembalian)"
                  className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs text-white placeholder:text-zinc-400"
                />
                {cashTenderedNum >= total && (
                  <p className="text-xs text-zinc-200 flex justify-between">
                    <span>Kembalian</span>
                    <strong>{formatRupiah(cashChange)}</strong>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Total & Submit */}
          <div className="pt-2 border-t border-white/10 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs text-zinc-400">Total Bayar</span>
              <span className="text-xl font-bold">{formatRupiah(total)}</span>
            </div>

            <button
              type="button"
              disabled={cartList.length === 0 || submitting}
              onClick={handleCheckout}
              className="w-full py-3 rounded-2xl bg-white text-zinc-950 font-bold text-sm hover:bg-zinc-200 disabled:opacity-50 transition flex items-center justify-center gap-2"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              {submitting ? 'Memproses...' : 'Bayar & Masuk Antrian'}
            </button>
          </div>
        </aside>
      </div>

      {/* Thermal Receipt Print Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 !m-0 z-50 bg-black/55 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm liquid-glass rounded-[2rem] p-6 space-y-4 relative">
            <button
              type="button"
              onClick={() => setReceiptOrder(null)}
              className="absolute right-4 top-4 p-1.5 rounded-xl text-zinc-500 hover:bg-black/5"
              aria-label="Tutup struk"
            >
              <X className="w-5 h-5" />
            </button>

            <div
              id="thermal-receipt"
              className="bg-white rounded-2xl border border-black/10 p-4 font-mono text-xs text-black space-y-2"
            >
              <div className="text-center border-b border-dashed border-black/30 pb-2">
                <p className="font-bold text-sm">CAFE ALL-IN-ONE</p>
                <p className="text-[10px]">
                  {new Date(receiptOrder.order.createdAt).toLocaleString(
                    'id-ID',
                  )}
                </p>
              </div>

              <div className="text-[11px] space-y-0.5 border-b border-dashed border-black/30 pb-2">
                <div className="flex justify-between">
                  <span>Order: {shortOrderCode(receiptOrder.order.id)}</span>
                  <span>{receiptOrder.tableLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kasir: {cashierName}</span>
                  <span>{receiptOrder.method.toUpperCase()}</span>
                </div>
                {receiptOrder.order.customerName && (
                  <div>Cust: {receiptOrder.order.customerName}</div>
                )}
              </div>

              <div className="space-y-1 border-b border-dashed border-black/30 pb-2">
                {(receiptOrder.order.items ?? []).map((item) => (
                  <div key={item.id}>
                    <div>{item.menuName || 'Menu'}</div>
                    <div className="flex justify-between text-[11px]">
                      <span>
                        {item.qty} x {formatRupiah(item.price)}
                      </span>
                      <span>{formatRupiah(item.price * item.qty)}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-0.5 font-bold">
                <div className="flex justify-between">
                  <span>TOTAL</span>
                  <span>{formatRupiah(receiptOrder.order.total)}</span>
                </div>
                {receiptOrder.cashPaid !== undefined && (
                  <>
                    <div className="flex justify-between font-normal text-[11px]">
                      <span>Tunai</span>
                      <span>{formatRupiah(receiptOrder.cashPaid)}</span>
                    </div>
                    <div className="flex justify-between font-normal text-[11px]">
                      <span>Kembalian</span>
                      <span>{formatRupiah(receiptOrder.change ?? 0)}</span>
                    </div>
                  </>
                )}
              </div>

              <p className="text-center text-[10px] pt-2 border-t border-dashed border-black/30">
                Terima kasih atas kunjungan Anda
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Cetak Struk 58mm
              </button>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="px-4 py-2.5 rounded-xl liquid-pill text-zinc-900 text-xs font-semibold hover:bg-white"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
