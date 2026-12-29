'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight,
  ClipboardList,
  Clock,
  Minus,
  Moon,
  Plus,
  Search,
  ShoppingBag,
  Sun,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  createQrOrder,
  fetchActiveTableOrders,
  initiateQrisPayment,
} from '@/lib/api';
import { getCategoryIcon } from '@/lib/categoryIcon';
import { formatRupiah, shortOrderCode } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import {
  CartItem,
  MenuItem,
  OrderResponse,
  TableMenuResponse,
} from '@/lib/types';
import { CartSheet } from './CartSheet';

const ORDER_STATUS_LABEL: Record<string, string> = {
  menunggu_pembayaran: 'Menunggu Bayar',
  dibayar: 'Dibayar',
  antrian: 'Masuk Antrian',
  diproses: 'Sedang Dibuat',
  siap: 'Siap Disajikan',
};

interface MenuBrowserProps {
  token: string;
  initialData: TableMenuResponse;
}

export function MenuBrowser({ token, initialData }: MenuBrowserProps) {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [ordersRendered, setOrdersRendered] = useState(false);
  const [ordersClosing, setOrdersClosing] = useState(false);
  const [activeOrders, setActiveOrders] = useState<OrderResponse[]>([]);

  useEffect(() => {
    if (ordersOpen) {
      setOrdersRendered(true);
      setOrdersClosing(false);
      return;
    }
    if (ordersRendered) {
      setOrdersClosing(true);
      const timer = setTimeout(() => {
        setOrdersRendered(false);
        setOrdersClosing(false);
      }, 220);
      return () => clearTimeout(timer);
    }
  }, [ordersOpen, ordersRendered]);

  useEffect(() => {
    let mounted = true;
    const loadActive = () => {
      if (document.hidden) return;
      fetchActiveTableOrders(token)
        .then((orders) => {
          if (mounted) setActiveOrders(orders);
        })
        .catch(() => {
          // ignore background refresh errors
        });
    };
    loadActive();
    const timer = setInterval(loadActive, 10000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [token]);

  const { table, categories } = initialData;

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories
      .filter(
        (cat) => selectedCategoryId === 'all' || cat.id === selectedCategoryId,
      )
      .map((cat) => ({
        ...cat,
        menus: cat.menus.filter(
          (menu) =>
            !q ||
            menu.name.toLowerCase().includes(q) ||
            (menu.description ?? '').toLowerCase().includes(q),
        ),
      }))
      .filter((cat) => cat.menus.length > 0);
  }, [categories, selectedCategoryId, searchQuery]);

  const cartItems = useMemo(() => Object.values(cart), [cart]);
  const totalQty = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.qty, 0),
    [cartItems],
  );
  const totalPrice = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.menu.price * item.qty, 0),
    [cartItems],
  );

  const addToCart = (menu: MenuItem) => {
    setCart((prev) => {
      const existing = prev[menu.id];
      return {
        ...prev,
        [menu.id]: {
          menu,
          qty: (existing?.qty ?? 0) + 1,
          note: existing?.note ?? '',
        },
      };
    });
  };

  const updateQty = (menuId: string, delta: number) => {
    setCart((prev) => {
      const existing = prev[menuId];
      if (!existing) return prev;
      const nextQty = existing.qty + delta;
      if (nextQty <= 0) {
        const next = { ...prev };
        delete next[menuId];
        return next;
      }
      return {
        ...prev,
        [menuId]: { ...existing, qty: nextQty },
      };
    });
  };

  const updateNote = (menuId: string, note: string) => {
    setCart((prev) => {
      const existing = prev[menuId];
      if (!existing) return prev;
      return {
        ...prev,
        [menuId]: { ...existing, note },
      };
    });
  };

  const handleSubmitOrder = async (options: {
    customerName: string;
    customerPhone: string;
    note: string;
    paymentMode: 'qris' | 'kasir';
  }) => {
    const order = await createQrOrder(token, {
      customerName: options.customerName,
      ...(options.customerPhone ? { customerPhone: options.customerPhone } : {}),
      ...(options.note ? { note: options.note } : {}),
      items: cartItems.map((item) => ({
        menuId: item.menu.id,
        qty: item.qty,
        ...(item.note.trim() ? { note: item.note.trim() } : {}),
      })),
    });

    if (options.paymentMode === 'qris') {
      const qris = await initiateQrisPayment(token, order.id);
      try {
        sessionStorage.setItem(`qris:${order.id}`, JSON.stringify(qris));
      } catch {
        // ignore storage quota errors
      }
    }

    setCart({});
    setCartOpen(false);
    router.push(`/order/${encodeURIComponent(order.id)}?mode=${options.paymentMode}`);
  };

  return (
    <div className="min-h-screen pb-28 max-w-lg mx-auto">
      {/* Sticky Liquid Glass Header */}
      <header className="sticky top-0 z-30 liquid-glass-blur shadow-[0_4px_20px_-14px_rgba(0,0,0,0.18)]">
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Cafe All-in-One"
              className="w-12 h-12 rounded-2xl object-cover shrink-0 border border-black/10 shadow-sm bg-white"
            />
            <div className="min-w-0">
              <h1 className="font-bold text-[13px] tracking-tight text-zinc-950 leading-tight truncate">
                {process.env.NEXT_PUBLIC_APP_NAME || 'Cafe All-in-One'}
              </h1>
              <p className="text-[10.5px] text-zinc-500 leading-tight truncate mt-0.5">
                Pesan dari meja Anda
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="px-2.5 py-1 rounded-full liquid-pill text-zinc-950 text-[11px] font-bold whitespace-nowrap">
              Meja {table.number}
              {table.area ? ` · ${table.area}` : ''}
              {table.isMeetingRoom ? ' · Rapat' : ''}
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              className={`p-2 rounded-xl liquid-pill hover:bg-white transition ${
                isDark ? 'text-zinc-100' : 'text-zinc-950'
              }`}
            >
              {isDark ? (
                <Sun className="w-4 h-4" strokeWidth={2} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={2} />
              )}
            </button>
            {activeOrders.length > 0 && (
              <button
                type="button"
                onClick={() => setOrdersOpen(true)}
                className="relative p-2 rounded-xl liquid-pill text-zinc-950 hover:bg-white transition"
                aria-label="Lihat pesanan aktif"
              >
                <ClipboardList className="w-4 h-4" />
                <span
                  key={activeOrders.length}
                  className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-zinc-950 text-white text-[10px] font-bold flex items-center justify-center anim-pop"
                >
                  {activeOrders.length}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative p-2 rounded-xl liquid-pill text-zinc-950 hover:bg-white transition"
              aria-label="Buka keranjang"
            >
              <ShoppingBag className="w-4 h-4" />
              {totalQty > 0 && (
                <span
                  key={totalQty}
                  className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-zinc-950 text-white text-[10px] font-bold flex items-center justify-center anim-pop"
                >
                  {totalQty}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kopi, makanan, atau snack..."
              className="w-full pl-9 pr-4 py-2 rounded-2xl bg-black/[0.04] border border-black/[0.07] text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:bg-white/90 focus:ring-2 focus:ring-zinc-900 transition"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-4 pb-3 flex gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap active:scale-[0.98] transition-all duration-150 ${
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
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap active:scale-[0.98] transition-all duration-150 ${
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
      </header>

      {/* Menu List */}
      <main className="px-4 pt-4 space-y-6">
        {/* Compact Latest Active Order Pill */}
        {activeOrders.length > 0 && (
          <div className="flex items-center gap-2 anim-fade-up">
            <Link
              href={`/order/${encodeURIComponent(activeOrders[0].id)}`}
              className="flex-1 min-w-0 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl liquid-glass hover:bg-white/80 active:scale-[0.98] transition-all duration-150"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="w-3.5 h-3.5 text-zinc-900 shrink-0" />
                <span className="font-bold text-xs text-zinc-950 whitespace-nowrap">
                  {shortOrderCode(activeOrders[0].id)}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 text-white text-[10px] font-semibold whitespace-nowrap">
                  {ORDER_STATUS_LABEL[activeOrders[0].status] ??
                    activeOrders[0].status}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-700 shrink-0" />
            </Link>
            {activeOrders.length > 1 && (
              <button
                type="button"
                onClick={() => setOrdersOpen(true)}
                className="px-3 py-2.5 rounded-2xl liquid-pill text-xs font-semibold text-zinc-900 hover:bg-white whitespace-nowrap"
              >
                +{activeOrders.length - 1} lainnya
              </button>
            )}
          </div>
        )}

        {filteredCategories.length === 0 ? (
          <div
            key={`${selectedCategoryId}-empty`}
            className="liquid-glass rounded-3xl p-10 text-center anim-fade-up"
          >
            <UtensilsCrossed className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
            <p className="font-semibold text-zinc-900 text-sm">
              Menu tidak ditemukan
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Belum ada item menu aktif di kategori ini atau coba kata kunci
              lain.
            </p>
          </div>
        ) : (
          <div key={selectedCategoryId} className="space-y-6 anim-fade-up">
          {filteredCategories.map((category) => {
            const CatIcon = getCategoryIcon(category.name);
            return (
            <section key={category.id} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-bold text-base tracking-tight text-zinc-950 flex items-center gap-1.5">
                  <CatIcon className="w-4 h-4 text-zinc-700" />
                  {category.name}
                </h2>
                <span className="text-xs text-zinc-500">
                  {category.menus.length} menu
                </span>
              </div>

              <div className="space-y-3">
                {category.menus.map((menu) => {
                  const inCart = cart[menu.id];
                  return (
                    <div
                      key={menu.id}
                      className="liquid-glass rounded-3xl p-3.5 flex gap-3.5 items-center transition-all duration-150 hover:shadow-md active:scale-[0.98]"
                    >
                      {menu.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={menu.imageUrl}
                          alt={menu.name}
                          loading="lazy"
                          decoding="async"
                          className="w-20 h-20 rounded-2xl object-cover shrink-0 bg-zinc-100"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-white to-zinc-200/80 dark:from-zinc-800 dark:to-zinc-900 border border-white dark:border-white/10 flex items-center justify-center shrink-0 text-zinc-800 dark:text-zinc-200 shadow-inner">
                          <CatIcon className="w-7 h-7" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm text-zinc-950 truncate">
                          {menu.name}
                        </h3>
                        {menu.description && (
                          <p className="text-xs text-zinc-500 line-clamp-2 mt-0.5">
                            {menu.description}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-zinc-950">
                            {formatRupiah(menu.price)}
                          </span>

                          {inCart ? (
                            <div className="flex items-center gap-1.5 bg-white/80 rounded-xl p-1 border border-black/10">
                              <button
                                type="button"
                                onClick={() => updateQty(menu.id, -1)}
                                className="w-7 h-7 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-900"
                                aria-label={`Kurangi ${menu.name}`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-6 text-center text-xs font-bold text-zinc-950">
                                {inCart.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQty(menu.id, 1)}
                                className="w-7 h-7 rounded-lg bg-zinc-950 text-white flex items-center justify-center"
                                aria-label={`Tambah ${menu.name}`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addToCart(menu)}
                              className="px-3.5 py-1.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 active:scale-[0.98] transition-all duration-150 flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Tambah
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
            );
          })}
          </div>
        )}
      </main>

      {/* Floating Dark Liquid Glass Cart Bar */}
      {totalQty > 0 && (
        <div className="fixed bottom-4 inset-x-0 z-40 px-4 max-w-lg mx-auto anim-slide-up">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full py-3.5 px-4 rounded-2xl liquid-glass-dark text-white flex items-center justify-between hover:bg-zinc-900 active:scale-[0.98] transition-all duration-150"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/15 text-white flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="text-xs text-zinc-300">{totalQty} item</p>
                <p className="text-sm font-bold">{formatRupiah(totalPrice)}</p>
              </div>
            </div>
            <span className="text-xs font-bold px-3.5 py-1.5 rounded-xl bg-white text-zinc-950">
              Lihat Keranjang
            </span>
          </button>
        </div>
      )}

      <CartSheet
        open={cartOpen}
        tableNumber={table.number}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateQty}
        onUpdateNote={updateNote}
        onSubmitOrder={handleSubmitOrder}
      />

      {/* Active Orders Drawer */}
      {ordersRendered && (
        <div
          className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center ${
            ordersClosing
              ? 'anim-backdrop-out pointer-events-none'
              : 'anim-backdrop-in'
          }`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOrdersOpen(false);
          }}
        >
          <div
            className={`w-full max-w-lg max-h-[80vh] liquid-glass rounded-t-[2rem] sm:rounded-[2rem] flex flex-col overflow-hidden will-change-transform ${
              ordersClosing ? 'anim-sheet-out' : 'anim-sheet-in'
            }`}
          >
            <div className="px-5 py-4 border-b border-black/10 flex items-center justify-between bg-white/45">
              <h2 className="font-bold text-sm text-zinc-950 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-zinc-900" />
                Pesanan Aktif · Meja {table.number} ({activeOrders.length})
              </h2>
              <button
                type="button"
                onClick={() => setOrdersOpen(false)}
                className="p-1.5 rounded-xl text-zinc-500 hover:bg-black/5 active:scale-[0.98] transition-all duration-150"
                aria-label="Tutup daftar pesanan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {activeOrders.map((order) => (
                <Link
                  key={order.id}
                  href={`/order/${encodeURIComponent(order.id)}`}
                  onClick={() => setOrdersOpen(false)}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/75 border border-black/[0.08] hover:bg-white active:scale-[0.98] transition-all duration-150"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-zinc-950">
                        Order {shortOrderCode(order.id)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-zinc-950 text-white text-[10px] font-semibold">
                        {ORDER_STATUS_LABEL[order.status] ?? order.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-1 truncate">
                      {formatRupiah(order.total)}
                      {order.customerName ? ` · ${order.customerName}` : ''}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-700 shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
