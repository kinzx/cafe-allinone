import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  Printer,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { getCategoryIcon } from '../lib/categoryIcon';
import { formatRupiah, shortOrderCode } from '../lib/format';
import { getPrinterSettings } from '../lib/settings';
import {
  CafeTable,
  MenuCategory,
  MenuItem,
  Order,
  PaymentMethod,
} from '../lib/types';
import { LiquidSelect } from './LiquidGlassPickers';

interface PosCashierViewProps {
  cashierName: string;
  onPaymentSuccess?: (order: Order) => void;
}

interface CartEntry {
  menu: MenuItem;
  qty: number;
  note: string;
}

interface SavedTicket {
  id: string;
  label: string;
  tableId: string;
  customerName: string;
  cart: Record<string, CartEntry>;
  savedAt: string;
}

const SAVED_TICKETS_KEY = 'cafe_pos_saved_tickets';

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
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [showTicketSheet, setShowTicketSheet] = useState(false);
  const [showSavedModal, setShowSavedModal] = useState(false);

  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [cashTendered, setCashTendered] = useState('');
  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [submitting, setSubmitting] = useState(false);

  const [savedTickets, setSavedTickets] = useState<SavedTicket[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_TICKETS_KEY);
      return raw ? (JSON.parse(raw) as SavedTicket[]) : [];
    } catch {
      return [];
    }
  });

  const [receiptOrder, setReceiptOrder] = useState<{
    order: Order;
    method: PaymentMethod;
    tableLabel: string;
    cashPaid?: number;
    change?: number;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_TICKETS_KEY, JSON.stringify(savedTickets));
    } catch {
      // ignore storage quota errors
    }
  }, [savedTickets]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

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

  const handleSaveTicket = () => {
    if (cartList.length === 0) return;
    const tableObj = tables.find((t) => t.id === selectedTableId);
    const label = tableObj
      ? `Meja ${tableObj.number}`
      : customerName.trim() || `Tiket #${savedTickets.length + 1}`;
    const nextTicket: SavedTicket = {
      id: `${Date.now()}`,
      label,
      tableId: selectedTableId,
      customerName: customerName.trim(),
      cart,
      savedAt: new Date().toISOString(),
    };
    setSavedTickets((prev) => [nextTicket, ...prev]);
    setCart({});
    setCustomerName('');
    setSelectedTableId('');
    setCashTendered('');
    setShowTicketSheet(false);
    setNotice(`Tiket "${label}" disimpan.`);
  };

  const handleRestoreTicket = (ticket: SavedTicket) => {
    setCart(ticket.cart);
    setSelectedTableId(ticket.tableId);
    setCustomerName(ticket.customerName);
    setSavedTickets((prev) => prev.filter((t) => t.id !== ticket.id));
    setShowSavedModal(false);
    setNotice(`Tiket "${ticket.label}" dimuat kembali.`);
  };

  const handleDeleteSavedTicket = (id: string) => {
    setSavedTickets((prev) => prev.filter((t) => t.id !== id));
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
      const printerPrefs = getPrinterSettings();
      setReceiptOrder({
        order,
        method: paymentMethod,
        tableLabel: tableObj ? `Meja ${tableObj.number}` : 'Takeaway',
        ...(paymentMethod === 'cash' && cashTenderedNum >= total
          ? { cashPaid: cashTenderedNum, change: cashTenderedNum - total }
          : {}),
      });
      if (printerPrefs.autoPrint) {
        window.setTimeout(() => window.print(), 250);
      }
      onPaymentSuccess?.({
        ...order,
        tableNumber: tableObj?.number ?? order.tableNumber,
        customerName: customerName.trim() || order.customerName,
      });

      setCart({});
      setCustomerName('');
      setCashTendered('');
      setSelectedTableId('');
      setShowTicketSheet(false);
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pesanan');
    } finally {
      setSubmitting(false);
    }
  };

  const renderCartPanelContent = (isSheet = false) => (
    <>
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <h3 className="font-bold text-sm flex items-center gap-2">
          <ShoppingBag className="w-4 h-4" />
          Tiket ({totalQty} item)
        </h3>
        <div className="flex items-center gap-2">
          {cartList.length > 0 && (
            <button
              type="button"
              onClick={() => setCart({})}
              className="text-[11px] text-zinc-400 hover:text-white"
            >
              Kosongkan
            </button>
          )}
          {isSheet && (
            <button
              type="button"
              onClick={() => setShowTicketSheet(false)}
              className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              aria-label="Tutup tiket"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Table & Customer */}
      <div className="grid grid-cols-2 gap-2">
        <LiquidSelect
          value={selectedTableId}
          onChange={setSelectedTableId}
          variant="dark"
          options={[
            { value: '', label: 'Takeaway' },
            ...tables.map((t) => ({
              value: t.id,
              label: `Meja ${t.number} (${t.status})`,
            })),
          ]}
          ariaLabel="Pilih meja"
        />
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
            Pilih menu untuk menambahkan ke tiket.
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

      {/* Total & Actions */}
      <div className="pt-2 border-t border-white/10 space-y-2.5">
        <div className="flex justify-between items-center">
          <span className="text-xs text-zinc-400">Total Bayar</span>
          <span className="text-xl font-bold">{formatRupiah(total)}</span>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={cartList.length === 0 || submitting}
            onClick={handleSaveTicket}
            className="px-3.5 py-3 rounded-2xl bg-white/10 border border-white/15 text-white font-semibold text-xs hover:bg-white/20 disabled:opacity-40 transition flex items-center justify-center gap-1.5"
          >
            <Bookmark className="w-3.5 h-3.5" />
            Simpan
          </button>
          <button
            type="button"
            disabled={cartList.length === 0 || submitting}
            onClick={handleCheckout}
            className="flex-1 py-3 rounded-2xl bg-white text-zinc-950 font-bold text-sm hover:bg-zinc-200 disabled:opacity-50 transition flex items-center justify-center gap-2"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            {submitting ? 'Memproses...' : 'Bayar & Antrikan'}
          </button>
        </div>
      </div>
    </>
  );

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-zinc-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memuat POS
        Kasir...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="hidden md:flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-950">
            Web POS Kasir
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Input pesanan manual, simpan tiket sementara, pilih meja, bayar, dan
            cetak struk thermal 58mm.
          </p>
        </div>
        {savedTickets.length > 0 && (
          <button
            type="button"
            onClick={() => setShowSavedModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl liquid-pill text-xs font-semibold text-zinc-900 hover:bg-white"
          >
            <Bookmark className="w-3.5 h-3.5" />
            Tiket Tersimpan ({savedTickets.length})
          </button>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-2xl liquid-glass border border-black/15 text-xs font-semibold text-zinc-950">
          {notice}
        </div>
      )}

      {/* ==================== MOBILE MONOCHROME GLASS LAYOUT ==================== */}
      <div className="md:hidden space-y-2.5">
        {/* Unified Ticket & Action Card */}
        <div className="liquid-glass-dark text-white rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowTicketSheet(true)}
              className="inline-flex items-center gap-2 font-bold text-sm"
            >
              <span>Tiket</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-white/25 bg-white/10 text-xs font-bold tabular-nums">
                <Receipt className="w-3 h-3" />
                {totalQty}
              </span>
            </button>

            <div className="flex items-center gap-1.5">
              {savedTickets.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSavedModal(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[11px] font-semibold hover:bg-white/20"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  {savedTickets.length}
                </button>
              )}
              {cartList.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart({})}
                  className="p-1.5 rounded-xl bg-white/10 border border-white/15 text-zinc-300 hover:text-white hover:bg-white/20"
                  aria-label="Kosongkan tiket"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-[1fr_1.6fr] gap-2">
            <button
              type="button"
              disabled={cartList.length === 0 || submitting}
              onClick={handleSaveTicket}
              className="py-2.5 px-3 rounded-xl bg-white/10 text-white border border-white/15 font-semibold text-xs tracking-wide uppercase hover:bg-white/20 disabled:opacity-40 transition inline-flex items-center justify-center gap-1.5"
            >
              <Bookmark className="w-3.5 h-3.5" />
              Simpan
            </button>
            <button
              type="button"
              disabled={cartList.length === 0 || submitting}
              onClick={() => setShowTicketSheet(true)}
              className="py-2.5 px-3 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 disabled:bg-white/20 disabled:text-zinc-400 transition flex items-center justify-center gap-1.5 leading-tight"
            >
              <span className="font-bold text-xs tracking-wide uppercase">
                Bayar
              </span>
              <span className="font-bold text-xs tabular-nums">
                · {formatRupiah(total)}
              </span>
            </button>
          </div>
        </div>

        {/* Category Dropdown + Search Icon Button */}
        <div className="flex items-stretch gap-1.5">
          <LiquidSelect
            value={selectedCategoryId}
            onChange={setSelectedCategoryId}
            variant="glass"
            size="sm"
            className="flex-1 min-w-0"
            options={[
              { value: 'all', label: 'Semua Item' },
              ...categories.map((cat) => ({
                value: cat.id,
                label: cat.name,
              })),
            ]}
            ariaLabel="Filter kategori"
          />
          <button
            type="button"
            onClick={() => setShowMobileSearch((v) => !v)}
            className={`w-11 shrink-0 rounded-xl flex items-center justify-center transition ${
              showMobileSearch
                ? 'liquid-glass-dark text-white'
                : 'liquid-glass text-zinc-900'
            }`}
            aria-label="Cari menu"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            showMobileSearch
              ? 'grid-rows-[1fr] opacity-100'
              : 'grid-rows-[0fr] opacity-0 pointer-events-none'
          }`}
        >
          <div className="overflow-hidden">
            <div className="relative pt-0.5">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari menu cepat..."
                tabIndex={showMobileSearch ? 0 : -1}
                className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-white border border-black/15 text-sm text-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 active:scale-[0.98] transition-all duration-150"
                  aria-label="Hapus pencarian"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Loyverse-style Single-Column Menu List */}
        <div className="liquid-glass rounded-2xl overflow-hidden divide-y divide-black/[0.08]">
          {filteredMenus.length === 0 ? (
            <p className="py-10 text-center text-xs text-zinc-500">
              Menu tidak ditemukan.
            </p>
          ) : (
            filteredMenus.map((menu) => {
              const inCart = cart[menu.id];
              const catName =
                categories.find((c) => c.id === menu.categoryId)?.name ?? '';
              const CatIcon = getCategoryIcon(catName);
              return (
                <button
                  key={menu.id}
                  type="button"
                  onClick={() => addItem(menu)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/70 active:bg-black/[0.04] transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-lg bg-zinc-200/80 border border-black/[0.08] overflow-hidden flex items-center justify-center shrink-0 text-zinc-700 relative">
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
                      {inCart && (
                        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-zinc-950 text-white text-[10px] font-bold flex items-center justify-center">
                          {inCart.qty}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-950 truncate">
                        {menu.name}
                      </p>
                      {inCart && (
                        <p className="text-[11px] text-zinc-600 font-semibold">
                          {inCart.qty}× di tiket
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-bold text-zinc-950 tabular-nums shrink-0">
                    {formatRupiah(menu.price)}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ==================== DESKTOP 2-COLUMN LAYOUT ==================== */}
      <div className="hidden md:grid md:grid-cols-[minmax(0,1fr)_300px] lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_360px] gap-4 items-start">
        {/* Left: Search + Category Pills + Menu Grid */}
        <div className="min-w-0 space-y-4">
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

          <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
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
                  className="text-left liquid-glass rounded-3xl p-4 hover:bg-white/85 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] transition-all duration-150 flex flex-col justify-between gap-3 relative"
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
        <aside className="liquid-glass-dark text-white rounded-3xl p-4 space-y-3.5 sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto">
          {renderCartPanelContent(false)}
        </aside>
      </div>

      {/* Mobile Ticket Bottom Sheet */}
      {showTicketSheet &&
        createPortal(
          <div
            className="fixed inset-0 !m-0 z-50 md:hidden bg-black/60 backdrop-blur-sm flex items-end animate-fade-in"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowTicketSheet(false);
            }}
          >
            <div className="w-full max-h-[90vh] overflow-y-auto liquid-glass-dark text-white rounded-t-3xl p-4 space-y-3.5 animate-sheet-up">
              {renderCartPanelContent(true)}
            </div>
          </div>,
          document.body,
        )}

      {/* Saved Tickets Modal */}
      {showSavedModal &&
        createPortal(
          <div
            className="fixed inset-0 !m-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowSavedModal(false);
            }}
          >
            <div className="w-full max-w-md liquid-glass rounded-3xl p-5 space-y-3 bg-white/95 animate-modal-in">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-zinc-950 flex items-center gap-2">
                  <Bookmark className="w-4 h-4" /> Tiket Tersimpan
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSavedModal(false)}
                  className="p-1.5 rounded-xl hover:bg-black/5 text-zinc-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {savedTickets.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  Belum ada tiket tersimpan.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {savedTickets.map((ticket) => {
                    const entries = Object.values(ticket.cart);
                    const qty = entries.reduce((s, e) => s + e.qty, 0);
                    const sum = entries.reduce(
                      (s, e) => s + e.menu.price * e.qty,
                      0,
                    );
                    return (
                      <div
                        key={ticket.id}
                        className="p-3 rounded-2xl bg-black/[0.04] border border-black/10 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-zinc-950 truncate">
                            {ticket.label}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            {qty} item · {formatRupiah(sum)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleRestoreTicket(ticket)}
                            className="px-3 py-1.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold"
                          >
                            Muat
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSavedTicket(ticket.id)}
                            className="p-1.5 rounded-xl liquid-pill text-zinc-600 hover:text-zinc-950"
                            aria-label="Hapus tiket tersimpan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}

      {/* Thermal Receipt Print Modal */}
      {receiptOrder &&
        createPortal(
          <div
            className="fixed inset-0 !m-0 z-50 bg-black/55 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
            onClick={(e) => {
              if (e.target === e.currentTarget) setReceiptOrder(null);
            }}
          >
            <div className="w-full max-w-sm liquid-glass rounded-[2rem] p-6 space-y-4 relative animate-modal-in">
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
                  <p className="font-bold text-sm">
                    {getPrinterSettings().storeName || 'CAFE ALL-IN-ONE'}
                  </p>
                  {getPrinterSettings().storeAddress && (
                    <p className="text-[10px]">
                      {getPrinterSettings().storeAddress}
                    </p>
                  )}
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
                  {getPrinterSettings().receiptFooter ||
                    'Terima kasih atas kunjungan Anda'}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 py-2.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  Cetak Struk {getPrinterSettings().paperSize}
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
          </div>,
          document.body,
        )}
    </div>
  );
}
