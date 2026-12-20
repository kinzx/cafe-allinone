'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight,
  ClipboardList,
  Clock,
  Coffee,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  createQrOrder,
  fetchActiveTableOrders,
  initiateQrisPayment,
} from '@/lib/api';
import { formatRupiah, shortOrderCode } from '@/lib/format';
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
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [activeOrders, setActiveOrders] = useState<OrderResponse[]>([]);

  useEffect(() => {
    let mounted = true;
    const loadActive = () => {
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
    router.push(
      `/m/${encodeURIComponent(token)}/order/${encodeURIComponent(order.id)}?mode=${options.paymentMode}`,
    );
  };

  return (
    <div className="min-h-screen pb-28 max-w-lg mx-auto bg-[#faf6f2]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-espresso-100">
        <div className="px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-espresso-900 text-amber-200 flex items-center justify-center">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-sm text-espresso-900 leading-tight">
                {process.env.NEXT_PUBLIC_APP_NAME || 'Cafe All-in-One'}
              </h1>
              <p className="text-[11px] text-espresso-500">
                Pesan langsung dari meja Anda
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="px-2.5 py-1.5 rounded-full bg-amber-100 text-espresso-900 text-xs font-bold">
              Meja {table.number}
              {table.area ? ` · ${table.area}` : ''}
            </div>
            {activeOrders.length > 0 && (
              <button
                type="button"
                onClick={() => setOrdersOpen(true)}
                className="relative p-2 rounded-xl bg-amber-50 border border-amber-200 text-espresso-900 hover:bg-amber-100 transition"
                aria-label="Lihat pesanan aktif"
              >
                <ClipboardList className="w-4 h-4" />
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {activeOrders.length}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative p-2 rounded-xl bg-espresso-50 border border-espresso-200 text-espresso-900 hover:bg-espresso-100 transition"
              aria-label="Buka keranjang"
            >
              <ShoppingBag className="w-4 h-4" />
              {totalQty > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-espresso-900 text-white text-[10px] font-bold flex items-center justify-center">
                  {totalQty}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kopi, makanan, atau snack..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-espresso-50 border border-espresso-100 text-sm focus:outline-none focus:ring-2 focus:ring-espresso-500"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-4 pb-3 flex gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
              selectedCategoryId === 'all'
                ? 'bg-espresso-900 text-white'
                : 'bg-espresso-50 text-espresso-700 hover:bg-espresso-100'
            }`}
          >
            Semua
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                selectedCategoryId === cat.id
                  ? 'bg-espresso-900 text-white'
                  : 'bg-espresso-50 text-espresso-700 hover:bg-espresso-100'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </header>

      {/* Menu List */}
      <main className="px-4 pt-4 space-y-6">
        {/* Compact Latest Active Order Pill (shows only 1; rest inside drawer) */}
        {activeOrders.length > 0 && (
          <div className="flex items-center gap-2">
            <Link
              href={`/m/${encodeURIComponent(token)}/order/${encodeURIComponent(activeOrders[0].id)}`}
              className="flex-1 min-w-0 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 hover:bg-amber-100/70 transition"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span className="font-bold text-xs text-espresso-900 whitespace-nowrap">
                  {shortOrderCode(activeOrders[0].id)}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-espresso-900 text-amber-200 text-[10px] font-semibold whitespace-nowrap">
                  {ORDER_STATUS_LABEL[activeOrders[0].status] ??
                    activeOrders[0].status}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-espresso-700 shrink-0" />
            </Link>
            {activeOrders.length > 1 && (
              <button
                type="button"
                onClick={() => setOrdersOpen(true)}
                className="px-3 py-2.5 rounded-2xl bg-white border border-espresso-200 text-xs font-semibold text-espresso-800 hover:bg-espresso-50 whitespace-nowrap"
              >
                +{activeOrders.length - 1} lainnya
              </button>
            )}
          </div>
        )}
        {filteredCategories.length === 0 ? (
          <div className="bg-white rounded-3xl border border-espresso-100 p-10 text-center">
            <UtensilsCrossed className="w-10 h-10 text-espresso-200 mx-auto mb-3" />
            <p className="font-semibold text-espresso-800 text-sm">
              Menu tidak ditemukan
            </p>
            <p className="text-xs text-espresso-500 mt-1">
              Belum ada item menu aktif di kategori ini atau coba kata kunci
              lain.
            </p>
          </div>
        ) : (
          filteredCategories.map((category) => (
            <section key={category.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base text-espresso-900">
                  {category.name}
                </h2>
                <span className="text-xs text-espresso-500">
                  {category.menus.length} menu
                </span>
              </div>

              <div className="space-y-3">
                {category.menus.map((menu) => {
                  const inCart = cart[menu.id];
                  return (
                    <div
                      key={menu.id}
                      className="bg-white rounded-2xl p-3.5 border border-espresso-100 shadow-sm flex gap-3.5 items-center"
                    >
                      {menu.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={menu.imageUrl}
                          alt={menu.name}
                          className="w-20 h-20 rounded-xl object-cover shrink-0 bg-espresso-50"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-amber-50 to-espresso-100 flex items-center justify-center shrink-0 text-espresso-600">
                          <Coffee className="w-7 h-7" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm text-espresso-900 truncate">
                          {menu.name}
                        </h3>
                        {menu.description && (
                          <p className="text-xs text-espresso-500 line-clamp-2 mt-0.5">
                            {menu.description}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-espresso-900">
                            {formatRupiah(menu.price)}
                          </span>

                          {inCart ? (
                            <div className="flex items-center gap-1.5 bg-espresso-50 rounded-xl p-1 border border-espresso-200">
                              <button
                                type="button"
                                onClick={() => updateQty(menu.id, -1)}
                                className="w-7 h-7 rounded-lg bg-white flex items-center justify-center text-espresso-800 shadow-sm"
                                aria-label={`Kurangi ${menu.name}`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-6 text-center text-xs font-bold text-espresso-900">
                                {inCart.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQty(menu.id, 1)}
                                className="w-7 h-7 rounded-lg bg-espresso-900 text-white flex items-center justify-center"
                                aria-label={`Tambah ${menu.name}`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addToCart(menu)}
                              className="px-3.5 py-1.5 rounded-xl bg-espresso-900 text-white text-xs font-semibold hover:bg-espresso-800 transition flex items-center gap-1"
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
          ))
        )}
      </main>

      {/* Floating Cart Bar */}
      {totalQty > 0 && (
        <div className="fixed bottom-4 inset-x-0 z-40 px-4 max-w-lg mx-auto">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full py-3.5 px-4 rounded-2xl bg-espresso-900 text-white shadow-xl flex items-center justify-between hover:bg-espresso-800 transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-300/20 text-amber-200 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="text-xs text-amber-100/90">{totalQty} item</p>
                <p className="text-sm font-bold">{formatRupiah(totalPrice)}</p>
              </div>
            </div>
            <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-300 text-espresso-900">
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
      {ordersOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center">
          <div className="w-full max-w-lg max-h-[80vh] bg-white rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-espresso-100 flex items-center justify-between">
              <h2 className="font-bold text-sm text-espresso-900 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-amber-700" />
                Pesanan Aktif · Meja {table.number} ({activeOrders.length})
              </h2>
              <button
                type="button"
                onClick={() => setOrdersOpen(false)}
                className="p-1.5 rounded-xl text-espresso-500 hover:bg-espresso-50"
                aria-label="Tutup daftar pesanan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {activeOrders.map((order) => (
                <Link
                  key={order.id}
                  href={`/m/${encodeURIComponent(token)}/order/${encodeURIComponent(order.id)}`}
                  onClick={() => setOrdersOpen(false)}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-espresso-50/70 border border-espresso-100 hover:bg-amber-50 transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-espresso-900">
                        Order {shortOrderCode(order.id)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-espresso-900 text-amber-200 text-[10px] font-semibold">
                        {ORDER_STATUS_LABEL[order.status] ?? order.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-espresso-600 mt-1 truncate">
                      {formatRupiah(order.total)}
                      {order.customerName ? ` · ${order.customerName}` : ''}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-espresso-700 shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
